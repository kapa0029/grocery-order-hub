const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const SQLITE_FILE = path.join(DATA_DIR, 'orders.db');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize SQLite with WAL (Write-Ahead Logging) for high concurrency
const db = new Database(SQLITE_FILE);
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');

// Schema Creation & Migration
function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS stores (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      locationCode TEXT NOT NULL,
      address TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS store_members (
      id TEXT PRIMARY KEY,
      clerkUserId TEXT DEFAULT '',
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'staff',
      storeId TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      passwordHash TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      storeId TEXT NOT NULL DEFAULT 'store_1',
      shortCode TEXT NOT NULL,
      customerName TEXT NOT NULL,
      customerPhone TEXT NOT NULL,
      items TEXT NOT NULL,
      pickupDate TEXT,
      pickupTime TEXT,
      paymentStatus TEXT NOT NULL DEFAULT 'unpaid',
      requiresSupplierOrder INTEGER NOT NULL DEFAULT 0,
      supplierOrderStatus TEXT NOT NULL DEFAULT 'not_needed',
      status TEXT NOT NULL DEFAULT 'ready_for_pickup',
      notes TEXT,
      createdBy TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      history TEXT NOT NULL DEFAULT '[]'
    );

    CREATE INDEX IF NOT EXISTS idx_orders_pickupDate ON orders(pickupDate);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_shortCode ON orders(shortCode);
    CREATE INDEX IF NOT EXISTS idx_orders_storeId ON orders(storeId);
  `);

  try {
    const orderColumns = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
    if (!orderColumns.includes('storeId')) {
      db.exec("ALTER TABLE orders ADD COLUMN storeId TEXT NOT NULL DEFAULT 'store_1';");
    }
  } catch (err) {
    console.warn('Migration column check note:', err.message);
  }

  try {
    const memberColumns = db.prepare('PRAGMA table_info(store_members)').all().map((c) => c.name);
    if (!memberColumns.includes('passwordHash')) {
      db.exec("ALTER TABLE store_members ADD COLUMN passwordHash TEXT DEFAULT '';");
    }
  } catch (err) {
    console.warn('Migration store_members column check note:', err.message);
  }
}

initSchema();

module.exports = db;
