const db = require('../config/database');

const BASE_SELECT = `
  SELECT 
    COUNT(CASE WHEN pickupDate = ? THEN 1 END) AS dueToday,
    COUNT(CASE WHEN pickupDate = ? THEN 1 END) AS dueTomorrow,
    COUNT(CASE WHEN requiresSupplierOrder = 1 AND supplierOrderStatus != 'arrived' THEN 1 END) AS pendingSupplier,
    COUNT(CASE WHEN paymentStatus = 'unpaid' THEN 1 END) AS unpaid,
    COUNT(*) AS totalActive
  FROM orders
  WHERE deletedAt IS NULL
    AND status NOT IN ('completed', 'cancelled')
`;

const statsModel = {
  getCounts({ today, tomorrow, workplaceId = null, storeId = null, storeIds = null }) {
    const params = [today, tomorrow];
    let sql = BASE_SELECT;

    if (workplaceId) {
      sql += ' AND workplaceId = ?';
      params.push(workplaceId);
    }

    if (storeId) {
      sql += ' AND storeId = ?';
      params.push(storeId);
    } else if (Array.isArray(storeIds) && storeIds.length > 0) {
      const placeholders = storeIds.map(() => '?').join(', ');
      sql += ` AND storeId IN (${placeholders})`;
      params.push(...storeIds);
    }

    const row = db.prepare(sql).get(...params);
    return {
      dueToday: row?.dueToday || 0,
      dueTomorrow: row?.dueTomorrow || 0,
      pendingSupplier: row?.pendingSupplier || 0,
      unpaid: row?.unpaid || 0,
      totalActive: row?.totalActive || 0
    };
  }
};

module.exports = statsModel;
