// Fills the DB with demo users and items so the UI looks alive.  Run: npm run seed
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

const addUser = (name, email, pw) => {
  const ex = db.prepare('SELECT id FROM users WHERE email=?').get(email);
  return ex ? ex.id : db.prepare('INSERT INTO users (name,email,password) VALUES (?,?,?)')
    .run(name, email, bcrypt.hashSync(pw, 10)).lastInsertRowid;
};
const aarav = addUser('Aarav Sharma', 'demo@portal.com', 'demo123');
const priya = addUser('Priya Verma', 'priya@portal.com', 'demo123');

if (db.prepare('SELECT COUNT(*) n FROM items').get().n === 0) {
  const ins = db.prepare('INSERT INTO items (user_id,type,title,description,category,location,date,status) VALUES (?,?,?,?,?,?,?,?)');
  const d = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  [
    [aarav, 'lost', 'Black leather wallet', 'Contains college ID card, a few cash notes and an ATM card. Slight tear near the zip.', 'Wallet', 'Central Library ground floor', d(3), 'open'],
    [priya, 'found', 'Wallet with ID card', 'Found a black leather wallet with a student ID inside, near the reading hall.', 'Wallet', 'Central Library', d(2), 'open'],
    [priya, 'lost', 'Blue Noise earbuds case', 'Blue charging case, left earbud has a small scratch.', 'Electronics', 'Computer Lab 2', d(5), 'open'],
    [aarav, 'found', 'Set of 3 keys on red keychain', 'Three keys with a red tag marked "H-12".', 'Keys', 'Main Gate bus stop', d(1), 'open'],
    [aarav, 'lost', 'Samsung Galaxy phone (grey)', 'Grey Samsung with a transparent cover and a crack at the top-left corner.', 'Phone', 'Canteen', d(4), 'open'],
    [priya, 'found', 'Grey backpack', 'Grey backpack with notebooks and a water bottle inside.', 'Bag', 'Block C staircase', d(6), 'open'],
    [priya, 'lost', 'Engineering Mathematics textbook', 'Name written on the first page: Priya V.', 'Books', 'Seminar Hall', d(8), 'resolved'],
    [aarav, 'found', 'Navy blue hoodie', 'Size M, found on a bench.', 'Clothing', 'Sports Ground', d(2), 'open'],
  ].forEach((r) => ins.run(...r));
  console.log('Demo items added.');
}
console.log('Demo logins:  demo@portal.com / demo123   priya@portal.com / demo123');
