const orderModel = require('../models/orderModel');
const { generateId } = require('../services/authService');
const { broadcast } = require('../services/websocketService');

function buildHistoryDiff(current, updates, user) {
  const history = current.history || [];
  const now = new Date().toISOString();

  if (updates.supplierOrderStatus && updates.supplierOrderStatus !== current.supplierOrderStatus) {
    history.push({ time: now, user, note: `Supplier order changed to ${updates.supplierOrderStatus}` });
  }

  if (updates.status && updates.status !== current.status) {
    history.push({ time: now, user, note: `Status changed to ${updates.status.replace(/_/g, ' ')}` });
  }

  if (updates.paymentStatus && updates.paymentStatus !== current.paymentStatus) {
    history.push({ time: now, user, note: `Payment marked ${updates.paymentStatus.toUpperCase()}` });
  }

  if (updates.isOrderEdit) {
    const detailFields = ['customerName', 'customerPhone', 'items', 'pickupDate', 'pickupTime', 'notes', 'storeId'];
    const hasFieldChanged = detailFields.some((f) => updates[f] !== undefined && String(updates[f]).trim() !== String(current[f] || '').trim());
    const hasFlagChanged = updates.requiresSupplierOrder !== undefined && Boolean(updates.requiresSupplierOrder) !== Boolean(current.requiresSupplierOrder);

    if (hasFieldChanged || hasFlagChanged) {
      history.push({ time: now, user, note: 'Order details updated' });
    }
  }

  return history;
}

const orderController = {
  getOrders(req, res) {
    const { storeId } = req.query;
    const orders = storeId && storeId !== 'all'
      ? orderModel.findByStore(storeId)
      : orderModel.findAll();
    res.json(orders);
  },

  getOrderById(req, res) {
    const order = orderModel.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(order);
  },

  createOrder(req, res) {
    const {
      storeId = 'store_1',
      customerName,
      customerPhone,
      items,
      pickupDate = '',
      pickupTime = '',
      paymentStatus = 'unpaid',
      requiresSupplierOrder = false,
      notes = '',
      createdBy = 'Staff'
    } = req.body;

    if (!customerName || !customerPhone || !items) {
      return res.status(400).json({ error: 'Missing required fields (Customer Name, Phone, and Items)' });
    }

    const shortCode = orderModel.getNextShortCode();
    const id = generateId('ord');
    const now = new Date().toISOString();
    const history = [
      {
        time: now,
        user: (createdBy || 'Staff').trim(),
        note: `Order #${shortCode} created (${paymentStatus === 'paid' ? 'Paid' : 'Unpaid'})`
      }
    ];

    const newOrder = {
      id,
      storeId: storeId || 'store_1',
      shortCode,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      items: items.trim(),
      pickupDate: (pickupDate || '').trim(),
      pickupTime: (pickupTime || '').trim(),
      paymentStatus: paymentStatus || 'unpaid',
      requiresSupplierOrder: requiresSupplierOrder ? 1 : 0,
      supplierOrderStatus: requiresSupplierOrder ? 'pending' : 'not_needed',
      status: requiresSupplierOrder ? 'pending_supplier' : 'ready_for_pickup',
      notes: (notes || '').trim(),
      createdBy: (createdBy || 'Staff').trim(),
      createdAt: now,
      updatedAt: now,
      history: JSON.stringify(history)
    };

    const saved = orderModel.create(newOrder);
    broadcast('ORDER_CREATED', saved);
    res.status(201).json(saved);
  },

  updateOrder(req, res) {
    const { id } = req.params;
    const current = orderModel.findById(id);
    if (!current) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const updates = { ...req.body };
    const user = updates.updatedBy || 'Staff';
    const historyEntries = buildHistoryDiff(current, updates, user);

    const merged = {
      id,
      storeId: updates.storeId !== undefined ? updates.storeId : (current.storeId || 'store_1'),
      customerName: updates.customerName !== undefined ? updates.customerName.trim() : current.customerName,
      customerPhone: updates.customerPhone !== undefined ? updates.customerPhone.trim() : current.customerPhone,
      items: updates.items !== undefined ? updates.items.trim() : current.items,
      pickupDate: updates.pickupDate !== undefined ? (updates.pickupDate || '').trim() : current.pickupDate,
      pickupTime: updates.pickupTime !== undefined ? (updates.pickupTime || '').trim() : current.pickupTime,
      paymentStatus: updates.paymentStatus !== undefined ? updates.paymentStatus : current.paymentStatus,
      requiresSupplierOrder: updates.requiresSupplierOrder !== undefined ? (updates.requiresSupplierOrder ? 1 : 0) : current.requiresSupplierOrder,
      supplierOrderStatus: updates.supplierOrderStatus !== undefined ? updates.supplierOrderStatus : current.supplierOrderStatus,
      status: updates.status !== undefined ? updates.status : current.status,
      notes: updates.notes !== undefined ? (updates.notes || '').trim() : current.notes,
      updatedAt: new Date().toISOString(),
      history: JSON.stringify(historyEntries)
    };

    const updated = orderModel.update(merged);

    if (merged.status === 'completed' || merged.status === 'cancelled') {
      orderModel.purgeExpired();
    }

    broadcast('ORDER_UPDATED', updated);
    res.json(updated);
  },

  deleteOrder(req, res) {
    const { id } = req.params;
    const current = orderModel.findById(id);
    if (!current) {
      return res.status(404).json({ error: 'Order not found' });
    }

    orderModel.delete(id);
    broadcast('ORDER_DELETED', { id, storeId: current.storeId });
    res.json({ success: true, deletedId: id });
  },

  purgeOrders(req, res) {
    const purgedCount = orderModel.purgeExpired();
    res.json({ success: true, purgedCount });
  }
};

module.exports = orderController;
