const db = require('../config/database');

const stmts = {
  selectAll: db.prepare('SELECT * FROM orders ORDER BY createdAt DESC'),
  selectByStore: db.prepare('SELECT * FROM orders WHERE storeId = ? ORDER BY createdAt DESC'),
  selectById: db.prepare('SELECT * FROM orders WHERE id = ?'),
  maxShortCode: db.prepare('SELECT MAX(CAST(shortCode AS INTEGER)) as maxCode FROM orders'),
  insert: db.prepare(`
    INSERT INTO orders (
      id, storeId, shortCode, customerName, customerPhone, items, pickupDate, pickupTime,
      paymentStatus, requiresSupplierOrder, supplierOrderStatus, status, notes,
      createdBy, createdAt, updatedAt, history
    ) VALUES (
      @id, @storeId, @shortCode, @customerName, @customerPhone, @items, @pickupDate, @pickupTime,
      @paymentStatus, @requiresSupplierOrder, @supplierOrderStatus, @status, @notes,
      @createdBy, @createdAt, @updatedAt, @history
    )
  `),
  update: db.prepare(`
    UPDATE orders SET
      storeId = @storeId,
      customerName = @customerName,
      customerPhone = @customerPhone,
      items = @items,
      pickupDate = @pickupDate,
      pickupTime = @pickupTime,
      paymentStatus = @paymentStatus,
      requiresSupplierOrder = @requiresSupplierOrder,
      supplierOrderStatus = @supplierOrderStatus,
      status = @status,
      notes = @notes,
      updatedAt = @updatedAt,
      history = @history
    WHERE id = @id
  `),
  delete: db.prepare('DELETE FROM orders WHERE id = ?'),
  countAll: db.prepare('SELECT COUNT(*) as count FROM orders'),
  purge: db.prepare(`
    DELETE FROM orders 
    WHERE (status = 'completed' OR status = 'cancelled')
      AND datetime(COALESCE(NULLIF(updatedAt,''), NULLIF(pickupDate,''), createdAt)) < datetime('now', '-30 days')
  `)
};

function formatRow(row) {
  if (!row) return null;
  return {
    ...row,
    storeId: row.storeId || 'store_1',
    requiresSupplierOrder: Boolean(row.requiresSupplierOrder),
    history: JSON.parse(row.history || '[]')
  };
}

const orderModel = {
  findAll() {
    return stmts.selectAll.all().map(formatRow);
  },

  findByStore(storeId) {
    return stmts.selectByStore.all(storeId).map(formatRow);
  },

  findById(id) {
    return formatRow(stmts.selectById.get(id));
  },

  getNextShortCode() {
    const result = stmts.maxShortCode.get();
    const max = result && result.maxCode ? Number(result.maxCode) : 100;
    return String(max + 1);
  },

  create(orderData) {
    stmts.insert.run(orderData);
    return formatRow(orderData);
  },

  update(orderData) {
    stmts.update.run(orderData);
    return formatRow(orderData);
  },

  delete(id) {
    const info = stmts.delete.run(id);
    return info.changes > 0;
  },

  purgeExpired() {
    try {
      const info = stmts.purge.run();
      return info.changes;
    } catch (err) {
      console.error('Error during purgeExpired:', err);
      return 0;
    }
  },

  countAll() {
    return stmts.countAll.get().count;
  },

  formatRow
};

module.exports = orderModel;
