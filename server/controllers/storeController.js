const db = require('../config/database');
const storeModel = require('../models/storeModel');
const orderModel = require('../models/orderModel');
const memberModel = require('../models/memberModel');
const { generateId, sanitizeStore, parseStoreIds } = require('../services/authService');
const { broadcast } = require('../services/websocketService');

const storeController = {
  getStores(req, res) {
    const workplaceId = req.user.workplaceId;
    if (!workplaceId) {
      return res.json([]);
    }

    const stores = storeModel.findByWorkplace(workplaceId);
    const userStoreIds = parseStoreIds(req.user.storeId);
    if (userStoreIds.includes('all')) {
      return res.json(stores.map(sanitizeStore));
    }

    const filtered = stores.filter((s) => userStoreIds.includes(s.id));
    res.json(filtered.map(sanitizeStore));
  },

  createStore(req, res) {
    const { name, locationCode, address = '', phone = '' } = req.body;
    const cleanName = (name || '').trim();
    const cleanCode = (locationCode || '').trim().toUpperCase();

    if (!cleanName || cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({ error: 'Store Name is required (2-100 characters)' });
    }
    if (!cleanCode || cleanCode.length < 2 || cleanCode.length > 12) {
      return res.status(400).json({ error: 'Location Code is required (2-12 characters, e.g. SEA-01)' });
    }

    if (phone && String(phone).trim()) {
      const cleanStorePhone = String(phone).trim();
      if (/[a-zA-Z]/.test(cleanStorePhone)) {
        return res.status(400).json({ error: 'Store phone number cannot contain extensions. Please provide a direct 10-digit phone number without extensions.' });
      }
      const storeDigits = cleanStorePhone.replace(/\D/g, '');
      if (cleanStorePhone.startsWith('+1') || (storeDigits.length === 11 && storeDigits.startsWith('1'))) {
        if (storeDigits.length !== 11) {
          return res.status(400).json({ error: 'Store phone numbers with country code 1 must have exactly 11 digits.' });
        }
      } else if (cleanStorePhone.startsWith('+')) {
        if (storeDigits.length < 7 || storeDigits.length > 15) {
          return res.status(400).json({ error: 'International store phone numbers must have between 7 and 15 digits.' });
        }
      } else if (storeDigits.length !== 10) {
        return res.status(400).json({ error: 'Store phone number must have exactly 10 digits without extensions.' });
      }
    }

    const workplaceId = req.user.workplaceId;
    const existing = storeModel.findByLocationCodeAndWorkplace(cleanCode, workplaceId);
    if (existing) {
      return res.status(409).json({ error: `A store location with code "${cleanCode}" already exists in your workplace.` });
    }

    const id = generateId('store');
    const store = {
      id,
      workplaceId,
      name: cleanName,
      locationCode: cleanCode,
      address: (address || '').trim().substring(0, 200),
      phone: (phone || '').trim().substring(0, 30),
      createdBy: req.user.id,
      createdAt: new Date().toISOString()
    };

    storeModel.create(store);
    const safeStore = sanitizeStore(store);
    broadcast('STORE_CREATED', safeStore, workplaceId);
    res.status(201).json(safeStore);
  },

  deleteStore(req, res) {
    const { id } = req.params;
    const workplaceId = req.user.workplaceId;

    // Scoped strictly to the authenticated user's workplace
    const store = storeModel.findByIdAndWorkplace(id, workplaceId);
    if (!store) {
      return res.status(404).json({ error: 'Store location not found' });
    }

    // Protect customer orders: Prevent deleting stores with active unfulfilled orders
    const storeOrders = orderModel.findByWorkplaceAndStore(workplaceId, id);
    const activeOrders = storeOrders.filter(
      (o) => o.status !== 'completed' && o.status !== 'cancelled'
    );

    if (activeOrders.length > 0) {
      return res.status(400).json({
        error: `Cannot delete "${store.name}": There are ${activeOrders.length} active customer order(s) assigned to this location. Please fulfill, reassign, or cancel them first.`
      });
    }

    // Atomic transaction: reassign any members in this workplace assigned to this store to 'all', then delete store
    const deleteTx = db.transaction(() => {
      memberModel.reassignStoreInWorkplace(workplaceId, id, 'all');
      storeModel.deleteByIdAndWorkplace(id, workplaceId);
    });
    deleteTx();

    broadcast('STORE_DELETED', { id }, workplaceId);
    res.json({ success: true, deletedId: id });
  }
};

module.exports = storeController;
