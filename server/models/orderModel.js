const db = require('../config/database');

const stmts = {
  selectAll: db.prepare('SELECT * FROM orders WHERE deletedAt IS NULL ORDER BY createdAt DESC'),
  selectByWorkplace: db.prepare('SELECT * FROM orders WHERE workplaceId = ? AND deletedAt IS NULL ORDER BY createdAt DESC'),
  selectByWorkplaceAndStore: db.prepare('SELECT * FROM orders WHERE workplaceId = ? AND storeId = ? AND deletedAt IS NULL ORDER BY createdAt DESC'),
  selectByStore: db.prepare('SELECT * FROM orders WHERE storeId = ? AND deletedAt IS NULL ORDER BY createdAt DESC'),
  selectArchivedByWorkplace: db.prepare('SELECT * FROM orders WHERE workplaceId = ? AND deletedAt IS NOT NULL ORDER BY deletedAt DESC'),
  selectArchivedByWorkplaceAndStore: db.prepare('SELECT * FROM orders WHERE workplaceId = ? AND storeId = ? AND deletedAt IS NOT NULL ORDER BY deletedAt DESC'),
  selectById: db.prepare('SELECT * FROM orders WHERE id = ?'),
  selectByIdAndWorkplace: db.prepare('SELECT * FROM orders WHERE id = ? AND workplaceId = ?'),
  maxShortCode: db.prepare('SELECT MAX(CAST(shortCode AS INTEGER)) as maxCode FROM orders'),
  maxShortCodeByWorkplace: db.prepare('SELECT MAX(CAST(shortCode AS INTEGER)) as maxCode FROM orders WHERE workplaceId = ?'),
  insert: db.prepare(`
    INSERT INTO orders (
      id, workplaceId, storeId, shortCode, customerName, customerPhone, items, pickupDate, pickupTime,
      paymentStatus, requiresSupplierOrder, supplierOrderStatus, status, notes,
      createdBy, createdAt, updatedAt, history, deletedAt, deletedBy
    ) VALUES (
      @id, @workplaceId, @storeId, @shortCode, @customerName, @customerPhone, @items, @pickupDate, @pickupTime,
      @paymentStatus, @requiresSupplierOrder, @supplierOrderStatus, @status, @notes,
      @createdBy, @createdAt, @updatedAt, @history, @deletedAt, @deletedBy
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
      history = @history,
      deletedAt = @deletedAt,
      deletedBy = @deletedBy
    WHERE id = @id
  `),
  softDelete: db.prepare(`
    UPDATE orders SET
      deletedAt = @deletedAt,
      deletedBy = @deletedBy,
      updatedAt = @updatedAt,
      history = @history
    WHERE id = @id AND workplaceId = @workplaceId
  `),
  restore: db.prepare(`
    UPDATE orders SET
      deletedAt = NULL,
      deletedBy = '',
      updatedAt = @updatedAt,
      history = @history
    WHERE id = @id AND workplaceId = @workplaceId
  `),
  delete: db.prepare('DELETE FROM orders WHERE id = ?'),
  deleteByIdAndWorkplace: db.prepare('DELETE FROM orders WHERE id = ? AND workplaceId = ?'),
  countAll: db.prepare('SELECT COUNT(*) as count FROM orders WHERE deletedAt IS NULL'),
  countByWorkplace: db.prepare('SELECT COUNT(*) as count FROM orders WHERE workplaceId = ? AND deletedAt IS NULL'),
  countArchivedByWorkplace: db.prepare('SELECT COUNT(*) as count FROM orders WHERE workplaceId = ? AND deletedAt IS NOT NULL'),
  purge: db.prepare(`
    DELETE FROM orders 
    WHERE deletedAt IS NOT NULL 
      AND datetime(deletedAt) < datetime('now', '-30 days')
  `),
  purgeByWorkplace: db.prepare(`
    DELETE FROM orders
    WHERE workplaceId = ?
      AND deletedAt IS NOT NULL
      AND datetime(deletedAt) < datetime('now', '-30 days')
  `)
};

function formatRow(row) {
  if (!row) return null;
  let history = [];
  try {
    history = typeof row.history === 'string' ? JSON.parse(row.history || '[]') : (row.history || []);
    if (!Array.isArray(history)) history = [];
  } catch {
    history = [];
  }
  return {
    ...row,
    workplaceId: row.workplaceId || '',
    storeId: row.storeId || 'store_1',
    requiresSupplierOrder: Boolean(row.requiresSupplierOrder),
    deletedAt: row.deletedAt || null,
    deletedBy: row.deletedBy || '',
    history
  };
}

const orderModel = {
  findAll() {
    return stmts.selectAll.all().map(formatRow);
  },

  findByWorkplace(workplaceId) {
    if (!workplaceId) return [];
    return stmts.selectByWorkplace.all(workplaceId).map(formatRow);
  },

  findByWorkplaceAndStore(workplaceId, storeId) {
    if (!workplaceId) return [];
    if (!storeId || storeId === 'all') {
      return stmts.selectByWorkplace.all(workplaceId).map(formatRow);
    }
    return stmts.selectByWorkplaceAndStore.all(workplaceId, storeId).map(formatRow);
  },

  findArchivedByWorkplace(workplaceId, storeId = null) {
    if (!workplaceId) return [];
    if (!storeId || storeId === 'all') {
      return stmts.selectArchivedByWorkplace.all(workplaceId).map(formatRow);
    }
    return stmts.selectArchivedByWorkplaceAndStore.all(workplaceId, storeId).map(formatRow);
  },

  findByStore(storeId) {
    return stmts.selectByStore.all(storeId).map(formatRow);
  },

  findById(id) {
    return formatRow(stmts.selectById.get(id));
  },

  findByIdAndWorkplace(id, workplaceId) {
    if (!id || !workplaceId) return null;
    return formatRow(stmts.selectByIdAndWorkplace.get(id, workplaceId));
  },

  getNextShortCode(workplaceId = null) {
    const result = workplaceId
      ? stmts.maxShortCodeByWorkplace.get(workplaceId)
      : stmts.maxShortCode.get();
    const max = result && result.maxCode ? Number(result.maxCode) : 100;
    return String(max + 1);
  },

  create(orderData) {
    const createTx = db.transaction((data) => {
      const now = new Date().toISOString();
      const insertPayload = {
        id: data.id,
        workplaceId: data.workplaceId || '',
        storeId: data.storeId || 'store_1',
        shortCode: data.shortCode || orderModel.getNextShortCode(data.workplaceId),
        customerName: data.customerName || '',
        customerPhone: data.customerPhone || '',
        items: data.items || '',
        pickupDate: data.pickupDate || '',
        pickupTime: data.pickupTime || '',
        paymentStatus: data.paymentStatus || 'unpaid',
        requiresSupplierOrder: data.requiresSupplierOrder ? 1 : 0,
        supplierOrderStatus: data.supplierOrderStatus || 'not_needed',
        status: data.status || 'ready_for_pickup',
        notes: data.notes || '',
        createdBy: data.createdBy || 'Staff',
        createdAt: data.createdAt || now,
        updatedAt: data.updatedAt || now,
        history: typeof data.history === 'string' ? data.history : JSON.stringify(data.history || []),
        deletedAt: data.deletedAt || null,
        deletedBy: data.deletedBy || ''
      };
      stmts.insert.run(insertPayload);
      return insertPayload;
    });
    const saved = createTx(orderData);
    return formatRow(saved);
  },

  update(orderData) {
    const now = new Date().toISOString();
    const updatePayload = {
      id: orderData.id,
      storeId: orderData.storeId || 'store_1',
      customerName: orderData.customerName || '',
      customerPhone: orderData.customerPhone || '',
      items: orderData.items || '',
      pickupDate: orderData.pickupDate || '',
      pickupTime: orderData.pickupTime || '',
      paymentStatus: orderData.paymentStatus || 'unpaid',
      requiresSupplierOrder: orderData.requiresSupplierOrder ? 1 : 0,
      supplierOrderStatus: orderData.supplierOrderStatus || 'not_needed',
      status: orderData.status || 'ready_for_pickup',
      notes: orderData.notes || '',
      updatedAt: orderData.updatedAt || now,
      history: typeof orderData.history === 'string' ? orderData.history : JSON.stringify(orderData.history || []),
      deletedAt: orderData.deletedAt || null,
      deletedBy: orderData.deletedBy || ''
    };
    stmts.update.run(updatePayload);
    return formatRow(orderData);
  },

  softDelete(id, workplaceId, deletedBy, history) {
    const now = new Date().toISOString();
    const historyJson = Array.isArray(history) ? JSON.stringify(history) : history;
    stmts.softDelete.run({
      id,
      workplaceId,
      deletedAt: now,
      deletedBy: deletedBy || '',
      updatedAt: now,
      history: historyJson
    });
    return orderModel.findByIdAndWorkplace(id, workplaceId);
  },

  restore(id, workplaceId, history) {
    const now = new Date().toISOString();
    const historyJson = Array.isArray(history) ? JSON.stringify(history) : history;
    stmts.restore.run({
      id,
      workplaceId,
      updatedAt: now,
      history: historyJson
    });
    return orderModel.findByIdAndWorkplace(id, workplaceId);
  },

  delete(id) {
    const info = stmts.delete.run(id);
    return info.changes > 0;
  },

  deleteByIdAndWorkplace(id, workplaceId) {
    const info = stmts.deleteByIdAndWorkplace.run(id, workplaceId);
    return info.changes > 0;
  },

  purgeExpired(workplaceId = null) {
    try {
      const info = workplaceId
        ? stmts.purgeByWorkplace.run(workplaceId)
        : stmts.purge.run();
      if (info.changes > 0) {
        console.log(`[retention] Purged ${info.changes} archived orders older than 30 days.`);
      }
      return info.changes;
    } catch (err) {
      console.error('Error during purgeExpired:', err);
      return 0;
    }
  },

  countAll(workplaceId = null) {
    if (workplaceId) {
      return stmts.countByWorkplace.get(workplaceId)?.count || 0;
    }
    return stmts.countAll.get().count;
  },

  countArchived(workplaceId = null) {
    if (workplaceId) {
      return stmts.countArchivedByWorkplace.get(workplaceId)?.count || 0;
    }
    return 0;
  },

  formatRow
};

module.exports = orderModel;
