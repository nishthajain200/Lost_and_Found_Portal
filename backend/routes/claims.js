const router = require('express').Router();
const db = require('../db');
const { auth, adminOnly } = require('../middleware/auth');

// Submit a claim on an item (someone says "this is mine" / "I found yours")
router.post('/item/:id', auth, (req, res) => {
  const item = db.prepare('SELECT * FROM items WHERE id=?').get(req.params.id);
  if (!item || item.status !== 'open') return res.status(404).json({ error: 'Item not available' });
  if (item.user_id === req.user.id) return res.status(400).json({ error: 'You cannot claim your own post' });
  if (!req.body.message || req.body.message.trim().length < 10)
    return res.status(400).json({ error: 'Describe proof of ownership (min 10 chars)' });
  if (db.prepare("SELECT 1 FROM claims WHERE item_id=? AND claimant_id=? AND status='pending'").get(item.id, req.user.id))
    return res.status(409).json({ error: 'You already have a pending claim on this item' });
  db.prepare('INSERT INTO claims (item_id,claimant_id,message) VALUES (?,?,?)')
    .run(item.id, req.user.id, req.body.message.trim());
  res.status(201).json({ ok: true });
});

// Claims on items I posted
router.get('/received', auth, (req, res) => res.json(db.prepare(`
  SELECT c.*, i.title, i.type, u.name AS claimant_name, u.email AS claimant_email
  FROM claims c JOIN items i ON i.id=c.item_id JOIN users u ON u.id=c.claimant_id
  WHERE i.user_id=? ORDER BY c.created_at DESC`).all(req.user.id)));

// Claims I made
router.get('/mine', auth, (req, res) => res.json(db.prepare(`
  SELECT c.*, i.title, i.type FROM claims c JOIN items i ON i.id=c.item_id
  WHERE c.claimant_id=? ORDER BY c.created_at DESC`).all(req.user.id)));

// Admin stats (declared before /:id routes)
router.get('/admin/stats', auth, adminOnly, (req, res) => res.json({
  users: db.prepare('SELECT COUNT(*) n FROM users').get().n,
  lost: db.prepare("SELECT COUNT(*) n FROM items WHERE type='lost'").get().n,
  found: db.prepare("SELECT COUNT(*) n FROM items WHERE type='found'").get().n,
  resolved: db.prepare("SELECT COUNT(*) n FROM items WHERE status='resolved'").get().n,
  pendingClaims: db.prepare("SELECT COUNT(*) n FROM claims WHERE status='pending'").get().n,
}));

// Item owner approves / rejects a claim. Approving resolves the item.
router.patch('/:id', auth, (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const claim = db.prepare(`SELECT c.*, i.user_id AS owner_id FROM claims c JOIN items i ON i.id=c.item_id WHERE c.id=?`).get(req.params.id);
  if (!claim) return res.status(404).json({ error: 'Claim not found' });
  if (claim.owner_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: 'Not allowed' });
  const tx = db.transaction(() => {
    db.prepare('UPDATE claims SET status=? WHERE id=?').run(status, claim.id);
    if (status === 'approved') {
      db.prepare("UPDATE items SET status='resolved' WHERE id=?").run(claim.item_id);
      db.prepare("UPDATE claims SET status='rejected' WHERE item_id=? AND id!=? AND status='pending'").run(claim.item_id, claim.id);
    }
  });
  tx();
  res.json({ ok: true });
});

module.exports = router;
