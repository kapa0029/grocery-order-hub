const db = require('../config/database');

const statsQuery = db.prepare(`
  SELECT 
    COUNT(CASE WHEN pickupDate = @today THEN 1 END) AS dueToday,
    COUNT(CASE WHEN pickupDate = @tomorrow THEN 1 END) AS dueTomorrow,
    COUNT(CASE WHEN requiresSupplierOrder = 1 AND supplierOrderStatus != 'arrived' THEN 1 END) AS pendingSupplier,
    COUNT(CASE WHEN paymentStatus = 'unpaid' THEN 1 END) AS unpaid,
    COUNT(*) AS totalActive
  FROM orders
  WHERE deletedAt IS NULL
    AND status NOT IN ('completed', 'cancelled')
    AND (@workplaceId IS NULL OR workplaceId = @workplaceId)
    AND (@storeId IS NULL OR storeId = @storeId)
`);

const statsModel = {
  getCounts({ today, tomorrow, workplaceId = null, storeId = null }) {
    const row = statsQuery.get({ today, tomorrow, workplaceId, storeId });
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
