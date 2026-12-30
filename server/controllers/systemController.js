const memberModel = require('../models/memberModel');

const systemController = {
  getStatus(req, res) {
    const memberCount = memberModel.count();
    res.json({
      initialized: memberCount > 0
    });
  }
};

module.exports = systemController;
