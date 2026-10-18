const db = require('../config/database');
const storeModel = require('../models/storeModel');
const memberModel = require('../models/memberModel');
const { broadcast } = require('../services/websocketService');

const systemController = {
  getStatus(req, res) {
    const storeCount = storeModel.count();
    const memberCount = memberModel.count();
    res.json({
      initialized: memberCount > 0,
      storeCount,
      memberCount
    });
  },

  cleanReset(req, res) {
    db.exec(`
      DELETE FROM stores;
      DELETE FROM store_members;
      DELETE FROM orders;
    `);
    broadcast('SYSTEM_RESET', { reset: true });
    res.json({ success: true, message: 'All demo data reset. System is a clean slate.' });
  }
};

module.exports = systemController;
