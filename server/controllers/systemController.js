const storeModel = require('../models/storeModel');
const memberModel = require('../models/memberModel');

const systemController = {
  getStatus(req, res) {
    const storeCount = storeModel.count();
    const memberCount = memberModel.count();
    res.json({
      initialized: memberCount > 0,
      storeCount,
      memberCount
    });
  }
};

module.exports = systemController;
