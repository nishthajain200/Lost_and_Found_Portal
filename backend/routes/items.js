const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const db = require('../db');
const { auth } = require('../middleware/auth');

const MATCHER_URL = process.env.MATCHER_URL || 'http://127.0.0.1:8000';

const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '..', 'uploads'),
    filename: (req, file, cb) =>
      cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    /image\/(png|jpe?g|webp|gif)/.test(file.mimetype) ? cb(null, true) : cb(new Error('Only image files allowed')),
});

const SELECT = `SELECT i.*, u.name AS owner_name FROM items i JOIN users u ON u.id=i.user_id`;

// List + search + filter
router.get('/', (req, res) => {
  const { type, category, q, status = 'open' } = req.query;
  const where = [], params = [];
  if (type) { where.push('i.type=?'); params.push(type); }
  if (category) { where.push('i.category=?'); params.push(category); }
  if (status !== 'all') { where.push('i.status=?'); params.push(status); }
  if (q) {
    where.push('(i.title LIKE ? OR i.description LIKE ? OR i.location LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY i.created_at DESC LIMIT 100`;
  res.json(db.prepare(sql).all(...params));
});

router.get('/mine', auth, (req, res) =>
  res.json(db.prepare(`${SELECT} WHERE i.user_id=? ORDER BY i.created_at DESC`).all(req.user.id)));

router.get('/:id', (req, res) => {
  const item = db.prepare(`${SELECT} WHERE i.id=?`).get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(item);
});

router.post('/', auth, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    const { type, title, description, category, location, date } = req.body;
    if (!['lost', 'found'].includes(type) || !title)
      return res.status(400).json({ error: 'Type (lost/found) and title are required' });
    const info = db.prepare(
      'INSERT INTO items (user_id,type,title,description,category,location,date,image) VALUES (?,?,?,?,?,?,?,?)'
    ).run(req.user.id, type, title.trim(), description || '', category || 'Other', location || '',
      date || new Date().toISOString().slice(0, 10), req.file ? req.file.filename : null);
    res.status(201).json({ id: info.lastInsertRowid });
  });
});

router.patch('/:id/resolve', auth, (req, res) => {
  const item = db.prepare('SELECT * FROM items WHERE id=?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  if (item.user_id !== req.user.id && req.user.role !== 'admin')
    return res.status(403).json({ error: 'Not allowed' });
  db.prepare("UPDATE items SET status='resolved' WHERE id=?").run(item.id);
  res.json({ ok: true });
});

router.delete('/:id', auth, (req, res) => {
  const item = db.prepare('SELECT * FROM items WHERE id=?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  if (item.user_id !== req.user.id && req.user.role !== 'admin')
    return res.status(403).json({ error: 'Not allowed' });
  db.prepare('DELETE FROM items WHERE id=?').run(item.id);
  res.json({ ok: true });
});

// Smart matching: asks the Python service, falls back to simple keyword overlap
router.get('/:id/matches', async (req, res) => {
  const item = db.prepare('SELECT * FROM items WHERE id=?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  const opposite = item.type === 'lost' ? 'found' : 'lost';
  const candidates = db.prepare("SELECT * FROM items WHERE type=? AND status='open'").all(opposite);
  let matches, engine = 'python-tfidf';
  try {
    const r = await fetch(`${MATCHER_URL}/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item, candidates }),
      signal: AbortSignal.timeout(3000),
    });
    matches = (await r.json()).matches;
  } catch {
    engine = 'node-fallback';
    matches = fallbackMatch(item, candidates);
  }
  res.json({ engine, matches });
});

function tokens(s) { return new Set((s || '').toLowerCase().match(/[a-z0-9]{3,}/g) || []); }
function fallbackMatch(item, candidates) {
  const a = tokens(`${item.title} ${item.description} ${item.location}`);
  return candidates.map((c) => {
    const b = tokens(`${c.title} ${c.description} ${c.location}`);
    const inter = [...a].filter((x) => b.has(x)).length;
    const score = inter / (new Set([...a, ...b]).size || 1);
    return { ...c, score: Math.round((score + (c.category === item.category ? 0.2 : 0)) * 100) };
  }).filter((m) => m.score >= 15).sort((x, y) => y.score - x.score).slice(0, 5);
}

module.exports = router;
