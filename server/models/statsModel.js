const db = require('../config/database');

const statsQuery = db.prepare(`
  SELECT 
    COUNT(CASE WHEN pickupDate = @today THEN 1 END) AS dueToday,
    COUNT(CASE WHEN requiresSupplierOrder = 1 AND supplierOrderStatus = 'pending' THEN 1 END) AS pendingSupplier,
    COUNT(CASE WHEN paymentStatus = 'unpaid' THEN 1 END) AS unpaid,
    COUNT(*) AS totalActive
  FROM orders
  WHERE status NOT IN ('completed', 'cancelled')
    AND (@storeId IS NULL OR storeId = @storeId)
`);

const statsModel = {
  getCounts({ today, storeId }) {
    const row = statsQuery.get({ today, storeId });
    return {
      dueToday: row?.dueToday || 0,
      pendingSupplier: row?.pendingSupplier || 0,
      unpaid: row?.unpaid || 0,
      totalActive: row?.totalActive || 0
    };
  }
};

module.exports = statsModel;
