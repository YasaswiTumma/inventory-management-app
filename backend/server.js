/**
 * Inventory Management Backend (single-file)
 * Node.js + Express + SQLite
 *
 * Usage:
 *  - npm install
 *  - node server.js
 *
 * Exposes /api/products endpoints required by the assignment.
 */

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const { body, validationResult } = require('express-validator');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure folders exist
if(!fs.existsSync(path.join(__dirname, 'uploads'))) fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
if(!fs.existsSync(path.join(__dirname, 'db'))) fs.mkdirSync(path.join(__dirname, 'db'), { recursive: true });

const DBFILE = path.join(__dirname, 'db', 'inventory.db');
const db = new sqlite3.Database(DBFILE);

// Initialize DB
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL COLLATE NOCASE,
    unit TEXT,
    category TEXT,
    brand TEXT,
    stock INTEGER NOT NULL DEFAULT 0,
    status TEXT,
    image TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);
  db.run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_products_name ON products(name)`);
  db.run(`CREATE TABLE IF NOT EXISTS inventory_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    old_stock INTEGER,
    new_stock INTEGER,
    changed_by TEXT,
    timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(product_id) REFERENCES products(id)
  )`);
});

// Helpers for async DB ops
const runAsync = (sql, params=[]) => new Promise((res, rej) => db.run(sql, params, function(err){ if(err) rej(err); else res(this); }));
const getAsync = (sql, params=[]) => new Promise((res, rej) => db.get(sql, params, (err,row)=> err ? rej(err) : res(row)));
const allAsync = (sql, params=[]) => new Promise((res, rej) => db.all(sql, params, (err,rows)=> err ? rej(err) : res(rows)));

// Multer config
const upload = multer({ dest: path.join(__dirname, 'uploads') });

// Routes
app.get('/api/products', async (req, res) => {
  try {
    // Optional filtering by category/name (server-side)
    const { category, page, limit, sort, order } = req.query;
    let sql = 'SELECT * FROM products';
    const params = [];
    if(category) { sql += ' WHERE category = ?'; params.push(category); }
    sql += ' ORDER BY id DESC';
    if(limit) {
      const l = parseInt(limit)||20;
      const p = (parseInt(page)||1) - 1;
      sql += ' LIMIT ? OFFSET ?';
      params.push(l, p * l);
    }
    const rows = await allAsync(sql, params);
    res.json(rows);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/products/search', async (req, res) => {
  try {
    const q = (req.query.name || '').trim();
    if(!q) return res.json([]);
    const rows = await allAsync('SELECT * FROM products WHERE name LIKE ? COLLATE NOCASE', [`%${q}%`]);
    res.json(rows);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/products/:id', [
  body('name').notEmpty().withMessage('name required'),
  body('stock').isInt({ min: 0 }).withMessage('stock must be integer >= 0')
], async (req, res) => {
  const errors = validationResult(req);
  if(!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const id = req.params.id;
  const { name, unit, category, brand, stock, status, image, changedBy } = req.body;
  try {
    // check name uniqueness
    const conflict = await getAsync('SELECT id FROM products WHERE name = ? AND id != ?', [name, id]);
    if(conflict) return res.status(400).json({ error: 'Product name already exists' });

    const old = await getAsync('SELECT stock FROM products WHERE id = ?', [id]);
    const oldStock = old ? old.stock : null;

    await runAsync(`UPDATE products SET name=?, unit=?, category=?, brand=?, stock=?, status=?, image=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [name, unit, category, brand, stock, status, image, id]);

    if(oldStock !== null && oldStock !== stock) {
      await runAsync(`INSERT INTO inventory_logs (product_id, old_stock, new_stock, changed_by) VALUES (?, ?, ?, ?)`,
        [id, oldStock, stock, changedBy || 'admin']);
    }
    const updated = await getAsync('SELECT * FROM products WHERE id = ?', [id]);
    res.json(updated);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/products/:id/history', async (req, res) => {
  try {
    const rows = await allAsync('SELECT * FROM inventory_logs WHERE product_id = ? ORDER BY timestamp DESC', [req.params.id]);
    res.json(rows);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products/import', upload.single('file'), async (req, res) => {
  if(!req.file) return res.status(400).json({ error: 'CSV file required (field name: file)' });
  const filePath = req.file.path;
  const results = [];
  const duplicates = [];
  let added = 0, skipped = 0;
  try {
    await new Promise((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv({ mapHeaders: ({ header }) => header.toLowerCase().trim() }))
        .on('data', (data) => results.push(data))
        .on('end', resolve)
        .on('error', reject);
    });

    for(const row of results) {
      const name = (row.name || '').trim();
      if(!name) { skipped++; continue; }
      const existing = await getAsync('SELECT id FROM products WHERE name = ? COLLATE NOCASE', [name]);
      if(existing) { duplicates.push({ name, existingId: existing.id }); skipped++; continue; }
      const stock = Number(row.stock) || 0;
      const status = row.status || (stock > 0 ? 'In Stock' : 'Out of Stock');
      await runAsync(`INSERT INTO products (name, unit, category, brand, stock, status, image) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [name, row.unit || '', row.category || '', row.brand || '', stock, status, row.image || '']);
      added++;
    }

    // cleanup
    try { fs.unlinkSync(filePath); } catch(e){}

    res.json({ added, skipped, duplicates });
  } catch(err) {
    try { fs.unlinkSync(filePath); } catch(e){}
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/products/export', async (req, res) => {
  try {
    const rows = await allAsync('SELECT name, unit, category, brand, stock, status, image FROM products');
    let csvOut = 'name,unit,category,brand,stock,status,image\n';
    rows.forEach(p=>{
      const esc = (s) => \`"\${String(s||'').replace(/"/g,'""')}"\`;
      csvOut += [esc(p.name), esc(p.unit), esc(p.category), esc(p.brand), p.stock, esc(p.status), esc(p.image)].join(',') + '\n';
    });
    res.setHeader('Content-Type','text/csv');
    res.setHeader('Content-Disposition','attachment; filename="products_export.csv"');
    res.send(csvOut);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=> console.log('Inventory backend running on port', PORT));
