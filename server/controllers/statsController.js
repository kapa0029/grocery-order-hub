const statsModel = require('../models/statsModel');
const { parseStoreIds, userHasStoreAccess } = require('../services/authService');

const statsController = {
  getStats(req, res) {
    const workplaceId = req.user.workplaceId;
    const { storeId, today: queryToday, tomorrow: queryTomorrow } = req.query;

    const pad = (n) => String(n).padStart(2, '0');
    const now = new Date();
    const fallbackToday = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const fallbackTomorrow = tomorrowDate.getFullYear() + '-' + pad(tomorrowDate.getMonth() + 1) + '-' + pad(tomorrowDate.getDate());

    const today = queryToday || fallbackToday;
    const tomorrow = queryTomorrow || fallbackTomorrow;

    const userStoreIds = parseStoreIds(req.user.storeId);
    let scopedStoreId = null;
    let scopedStoreIds = null;

    if (storeId && storeId !== 'all') {
      if (!userHasStoreAccess(req.user, storeId)) {
        return res.status(403).json({ error: 'Access denied: You do not have permission for this store location.' });
      }
      scopedStoreId = storeId;
    } else if (!userStoreIds.includes('all')) {
      scopedStoreIds = userStoreIds;
    }

    const stats = statsModel.getCounts({
      today,
      tomorrow,
      workplaceId,
      storeId: scopedStoreId,
      storeIds: scopedStoreIds
    });

    res.json(stats);
  }
};

module.exports = statsController;
