const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { auth, sign } = require('../middleware/auth');

router.post('/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6)
    return res.status(400).json({ error: 'Name, email and a 6+ char password are required' });
  if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email.trim().toLowerCase()))
    return res.status(409).json({ error: 'Email already registered' });
  const info = db.prepare('INSERT INTO users (name,email,password) VALUES (?,?,?)')
    .run(name.trim(), email.trim().toLowerCase(), bcrypt.hashSync(password, 10));
  const user = { id: info.lastInsertRowid, name: name.trim(), role: 'user' };
  res.json({ token: sign(user), user });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const u = db.prepare('SELECT * FROM users WHERE email=?').get((email || '').trim().toLowerCase());
  if (!u || !bcrypt.compareSync(password || '', u.password))
    return res.status(401).json({ error: 'Invalid email or password' });
  const user = { id: u.id, name: u.name, role: u.role };
  res.json({ token: sign(user), user });
});

router.get('/me', auth, (req, res) => res.json({ user: req.user }));
module.exports = router;
