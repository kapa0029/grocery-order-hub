const storeModel = require('../models/storeModel');
const { generateId } = require('../services/authService');
const { broadcast } = require('../services/websocketService');

const storeController = {
  getStores(req, res) {
    const stores = storeModel.findAll();
    res.json(stores);
  },

  createStore(req, res) {
    const { name, locationCode, address = '', phone = '' } = req.body;
    if (!name || !locationCode) {
      return res.status(400).json({ error: 'Store Name and Location Code required' });
    }

    const id = generateId('store');
    const store = {
      id,
      name: name.trim(),
      locationCode: locationCode.trim().toUpperCase(),
      address: address.trim(),
      phone: phone.trim(),
      createdAt: new Date().toISOString()
    };

    storeModel.create(store);
    broadcast('STORE_CREATED', store);
    res.status(201).json(store);
  },

  deleteStore(req, res) {
    const { id } = req.params;
    const store = storeModel.findById(id);
    if (!store) {
      return res.status(404).json({ error: 'Store location not found' });
    }

    storeModel.delete(id);
    broadcast('STORE_DELETED', { id });
    res.json({ success: true, deletedId: id });
  }
};

module.exports = storeController;
