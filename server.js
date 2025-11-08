const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new sqlite3.Database('users.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id TEXT UNIQUE NOT NULL,
    clicks INTEGER DEFAULT 0,
    usdt REAL DEFAULT 0,
    timeLeft INTEGER DEFAULT 10800,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS withdrawals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id TEXT NOT NULL,
    amount REAL NOT NULL,
    address TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
});

app.get('/user/:telegram_id', (req, res) => {
  const { telegram_id } = req.params;
  db.get("SELECT * FROM users WHERE telegram_id = ?", [telegram_id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) {
      db.run("INSERT INTO users (telegram_id) VALUES (?)", [telegram_id], function () {
        res.json({ telegram_id, clicks: 0, usdt: 0, timeLeft: 10800 });
      });
    } else res.json(row);
  });
});

app.post('/update', (req, res) => {
  const { telegram_id, clicks, usdt, timeLeft } = req.body;
  db.run(
    `UPDATE users SET clicks = ?, usdt = ?, timeLeft = ?, last_updated = CURRENT_TIMESTAMP WHERE telegram_id = ?`,
    [clicks, usdt, timeLeft, telegram_id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    }
  );
});

app.post('/withdraw', (req, res) => {
  const { telegram_id, amount, address } = req.body;
  db.run(
    `INSERT INTO withdrawals (telegram_id, amount, address) VALUES (?, ?, ?)`,
    [telegram_id, amount, address],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, id: this.lastID });
    }
  );
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
