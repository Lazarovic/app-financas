const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const db = new Database(process.env.DB_PATH || '/data/financas.db');

db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK (type IN ('income','expense')),
    amount REAL NOT NULL CHECK (amount > 0),
    category TEXT NOT NULL,
    description TEXT DEFAULT '',
    date TEXT NOT NULL
  );
`);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function validTransaction(body) {
  const errors = [];
  if (body.type !== 'income' && body.type !== 'expense') errors.push('type deve ser "income" ou "expense"');
  if (typeof body.amount !== 'number' || !(body.amount > 0)) errors.push('amount deve ser um número positivo');
  if (!body.category || typeof body.category !== 'string') errors.push('category é obrigatória');
  if (!body.date || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) errors.push('date deve estar no formato YYYY-MM-DD');
  return errors;
}

app.get('/api/transactions', (req, res) => {
  const { month } = req.query;
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const rows = db.prepare(
      `SELECT * FROM transactions WHERE substr(date,1,7) = ? ORDER BY date DESC, id DESC`
    ).all(month);
    return res.json(rows);
  }
  res.json(db.prepare(`SELECT * FROM transactions ORDER BY date DESC, id DESC`).all());
});

app.post('/api/transactions', (req, res) => {
  const errors = validTransaction(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });
  const { type, amount, category, description = '', date } = req.body;
  const round = Math.round(amount * 100) / 100;
  const result = db.prepare(
    `INSERT INTO transactions (type, amount, category, description, date) VALUES (?,?,?,?,?)`
  ).run(type, round, category.trim(), String(description || '').trim(), date);
  res.status(201).json(db.prepare(`SELECT * FROM transactions WHERE id = ?`).get(result.lastInsertRowid));
});

app.delete('/api/transactions/:id', (req, res) => {
  const result = db.prepare(`DELETE FROM transactions WHERE id = ?`).run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Transação não encontrada' });
  res.status(204).end();
});

app.get('/api/summary', (req, res) => {
  const totals = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type='income' THEN amount END), 0) AS income,
      COALESCE(SUM(CASE WHEN type='expense' THEN amount END), 0) AS expenses
    FROM transactions
  `).get();
  const byCategory = db.prepare(`
    SELECT type, category, SUM(amount) AS total
    FROM transactions
    GROUP BY type, category
    ORDER BY total DESC
  `).all();
  const monthly = db.prepare(`
    SELECT substr(date,1,7) AS month,
      SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS income,
      SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expenses
    FROM transactions
    GROUP BY month
    ORDER BY month
  `).all();
  const balance = Math.round((totals.income - totals.expenses) * 100) / 100;
  res.json({ totals: { ...totals, balance }, byCategory, monthly });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`Finanças a correr na porta ${PORT}`));
