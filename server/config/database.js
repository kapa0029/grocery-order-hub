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
    CREATE TABLE IF NOT EXISTS workplaces (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      createdBy TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stores (
      id TEXT PRIMARY KEY,
      workplaceId TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      locationCode TEXT NOT NULL,
      address TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      createdBy TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS store_members (
      id TEXT PRIMARY KEY,
      workplaceId TEXT NOT NULL DEFAULT '',
      clerkUserId TEXT DEFAULT '',
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'staff',
      storeId TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      passwordHash TEXT DEFAULT '',
      createdBy TEXT DEFAULT '',
      createdAt TEXT NOT NULL,
      emailVerified INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS email_verifications (
      email TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      expiresAt TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      workplaceId TEXT NOT NULL DEFAULT '',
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
      history TEXT NOT NULL DEFAULT '[]',
      deletedAt TEXT DEFAULT NULL,
      deletedBy TEXT DEFAULT ''
    );
  `);

  try {
    const storeColumns = db.prepare('PRAGMA table_info(stores)').all().map((c) => c.name);
    if (!storeColumns.includes('workplaceId')) {
      db.exec("ALTER TABLE stores ADD COLUMN workplaceId TEXT NOT NULL DEFAULT '';");
    }
    if (!storeColumns.includes('createdBy')) {
      db.exec("ALTER TABLE stores ADD COLUMN createdBy TEXT DEFAULT '';");
    }
  } catch (err) {
    console.warn('Migration stores column check note:', err.message);
  }

  try {
    const memberColumns = db.prepare('PRAGMA table_info(store_members)').all().map((c) => c.name);
    if (!memberColumns.includes('workplaceId')) {
      db.exec("ALTER TABLE store_members ADD COLUMN workplaceId TEXT NOT NULL DEFAULT '';");
    }
    if (!memberColumns.includes('createdBy')) {
      db.exec("ALTER TABLE store_members ADD COLUMN createdBy TEXT DEFAULT '';");
    }
    if (!memberColumns.includes('passwordHash')) {
      db.exec("ALTER TABLE store_members ADD COLUMN passwordHash TEXT DEFAULT '';");
    }
    if (!memberColumns.includes('emailVerified')) {
      db.exec("ALTER TABLE store_members ADD COLUMN emailVerified INTEGER NOT NULL DEFAULT 1;");
    }
  } catch (err) {
    console.warn('Migration store_members column check note:', err.message);
  }

  try {
    const orderColumns = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
    if (!orderColumns.includes('storeId')) {
      db.exec("ALTER TABLE orders ADD COLUMN storeId TEXT NOT NULL DEFAULT 'store_1';");
    }
    if (!orderColumns.includes('workplaceId')) {
      db.exec("ALTER TABLE orders ADD COLUMN workplaceId TEXT NOT NULL DEFAULT '';");
    }
    if (!orderColumns.includes('deletedAt')) {
      db.exec("ALTER TABLE orders ADD COLUMN deletedAt TEXT DEFAULT NULL;");
    }
    if (!orderColumns.includes('deletedBy')) {
      db.exec("ALTER TABLE orders ADD COLUMN deletedBy TEXT DEFAULT '';");
    }
  } catch (err) {
    console.warn('Migration order columns check note:', err.message);
  }

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_stores_workplace ON stores(workplaceId);
    CREATE INDEX IF NOT EXISTS idx_members_workplace ON store_members(workplaceId);
    CREATE INDEX IF NOT EXISTS idx_orders_workplace ON orders(workplaceId);
    CREATE INDEX IF NOT EXISTS idx_orders_pickupDate ON orders(pickupDate);
    CREATE INDEX IF NOT EXISTS idx_orders_store_pickup ON orders(storeId, pickupDate);
    CREATE INDEX IF NOT EXISTS idx_orders_shortCode ON orders(shortCode);
    CREATE INDEX IF NOT EXISTS idx_orders_storeId ON orders(storeId);
    CREATE INDEX IF NOT EXISTS idx_orders_deletedAt ON orders(deletedAt);
    CREATE INDEX IF NOT EXISTS idx_orders_workplace_deleted ON orders(workplaceId, deletedAt);
    DROP INDEX IF EXISTS idx_orders_status;
  `);

  // Backfill existing records if workplaceId is empty
  try {
    const orphanMembers = db.prepare("SELECT * FROM store_members WHERE workplaceId IS NULL OR workplaceId = ''").all();
    for (const mem of orphanMembers) {
      const wpId = `wp_${mem.id}`;
      const now = mem.createdAt || new Date().toISOString();
      const wpName = `${mem.name || 'My'}'s Workplace`;
      db.prepare(`
        INSERT OR IGNORE INTO workplaces (id, name, createdBy, createdAt)
        VALUES (?, ?, ?, ?)
      `).run(wpId, wpName, mem.id, now);

      db.prepare('UPDATE store_members SET workplaceId = ? WHERE id = ?').run(wpId, mem.id);
    }

    // Backfill stores if any lack workplaceId
    const firstWp = db.prepare('SELECT id FROM workplaces LIMIT 1').get();
    if (firstWp) {
      db.prepare("UPDATE stores SET workplaceId = ? WHERE workplaceId IS NULL OR workplaceId = ''").run(firstWp.id);
      db.prepare("UPDATE orders SET workplaceId = ? WHERE workplaceId IS NULL OR workplaceId = ''").run(firstWp.id);
    }
  } catch (err) {
    console.warn('Migration data backfill note:', err.message);
  }
}

initSchema();

module.exports = db;
