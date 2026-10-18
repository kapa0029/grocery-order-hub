const statsModel = require('../models/statsModel');

const statsController = {
  getStats(req, res) {
    const { storeId } = req.query;
    const today = new Date().toISOString().split('T')[0];
    const scopedStoreId = storeId && storeId !== 'all' ? storeId : null;

    const stats = statsModel.getCounts({
      today,
      storeId: scopedStoreId
    });

    res.json(stats);
  }
};

module.exports = statsController;
