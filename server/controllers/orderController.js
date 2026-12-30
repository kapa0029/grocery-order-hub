const orderModel = require('../models/orderModel');
const storeModel = require('../models/storeModel');
const { generateId, parseStoreIds, userHasStoreAccess } = require('../services/authService');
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

const ALLOWED_STATUSES = ['pending_supplier', 'ready_for_pickup', 'completed', 'cancelled'];
const ALLOWED_SUPPLIER_STATUSES = ['not_needed', 'pending', 'ordered', 'arrived'];
const ALLOWED_PAYMENT_STATUSES = ['unpaid', 'paid'];

const orderController = {
  getOrders(req, res) {
    const workplaceId = req.user.workplaceId;
    if (!workplaceId) {
      return res.json([]);
    }

    const { storeId, archived } = req.query;
    const userStoreIds = parseStoreIds(req.user.storeId);
    const hasAllAccess = userStoreIds.includes('all');

    if (archived === 'true') {
      if (!hasAllAccess) {
        if (storeId && storeId !== 'all') {
          if (!userHasStoreAccess(req.user, storeId)) {
            return res.status(403).json({ error: 'Access denied: You do not have permission to view orders for this store location.' });
          }
          const orders = orderModel.findArchivedByWorkplace(workplaceId, storeId);
          return res.json(orders);
        }
        const allArchived = orderModel.findArchivedByWorkplace(workplaceId);
        const scoped = allArchived.filter((o) => userStoreIds.includes(o.storeId));
        return res.json(scoped);
      }

      const orders = storeId && storeId !== 'all'
        ? orderModel.findArchivedByWorkplace(workplaceId, storeId)
        : orderModel.findArchivedByWorkplace(workplaceId);
      return res.json(orders);
    }

    if (!hasAllAccess) {
      if (storeId && storeId !== 'all') {
        if (!userHasStoreAccess(req.user, storeId)) {
          return res.status(403).json({ error: 'Access denied: You do not have permission to view orders for this store location.' });
        }
        const orders = orderModel.findByWorkplaceAndStore(workplaceId, storeId);
        return res.json(orders);
      }
      const allOrders = orderModel.findByWorkplace(workplaceId);
      const scoped = allOrders.filter((o) => userStoreIds.includes(o.storeId));
      return res.json(scoped);
    }

    const orders = storeId && storeId !== 'all'
      ? orderModel.findByWorkplaceAndStore(workplaceId, storeId)
      : orderModel.findByWorkplace(workplaceId);

    res.json(orders);
  },

  getArchivedOrders(req, res) {
    const workplaceId = req.user.workplaceId;
    if (!workplaceId) {
      return res.json([]);
    }

    const { storeId } = req.query;
    const userStoreIds = parseStoreIds(req.user.storeId);
    const hasAllAccess = userStoreIds.includes('all');

    if (!hasAllAccess) {
      if (storeId && storeId !== 'all') {
        if (!userHasStoreAccess(req.user, storeId)) {
          return res.status(403).json({ error: 'Access denied: You do not have permission to view orders for this store location.' });
        }
        const orders = orderModel.findArchivedByWorkplace(workplaceId, storeId);
        return res.json(orders);
      }
      const allArchived = orderModel.findArchivedByWorkplace(workplaceId);
      const scoped = allArchived.filter((o) => userStoreIds.includes(o.storeId));
      return res.json(scoped);
    }

    const orders = storeId && storeId !== 'all'
      ? orderModel.findArchivedByWorkplace(workplaceId, storeId)
      : orderModel.findArchivedByWorkplace(workplaceId);

    res.json(orders);
  },

  getOrderById(req, res) {
    const workplaceId = req.user.workplaceId;
    const order = orderModel.findByIdAndWorkplace(req.params.id, workplaceId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (!userHasStoreAccess(req.user, order.storeId)) {
      return res.status(403).json({ error: 'Access denied: You do not have permission to view orders for this store location.' });
    }
    res.json(order);
  },

  createOrder(req, res) {
    const workplaceId = req.user.workplaceId;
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

    const cleanName = (customerName || '').trim();
    const cleanPhone = (customerPhone || '').trim();
    const cleanItems = (items || '').trim();

    if (!cleanName || cleanName.length < 1 || cleanName.length > 100) {
      return res.status(400).json({ error: 'Customer Name is required (1-100 characters)' });
    }
    if (!cleanPhone || cleanPhone.length < 3 || cleanPhone.length > 30) {
      return res.status(400).json({ error: 'Valid Customer Phone is required (3-30 characters)' });
    }
    if (/[a-zA-Z]/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Phone number cannot contain extensions. Please provide a direct 10-digit phone number without extensions.' });
    }
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (cleanPhone.startsWith('+1') || (phoneDigits.length === 11 && phoneDigits.startsWith('1'))) {
      if (phoneDigits.length !== 11) {
        return res.status(400).json({ error: 'North American phone numbers with country code 1 must have exactly 11 digits.' });
      }
    } else if (cleanPhone.startsWith('+')) {
      if (phoneDigits.length < 7 || phoneDigits.length > 15) {
        return res.status(400).json({ error: 'International phone numbers must have between 7 and 15 digits.' });
      }
    } else if (phoneDigits.length !== 10) {
      return res.status(400).json({ error: 'Standard customer phone numbers must have exactly 10 digits without extensions.' });
    }
    if (!cleanItems || cleanItems.length < 1) {
      return res.status(400).json({ error: 'Order items description is required' });
    }

    // Verify storeId belongs to this workplace
    const targetStore = storeModel.findByIdAndWorkplace(storeId, workplaceId);
    if (!targetStore) {
      return res.status(400).json({ error: 'Invalid store location selection' });
    }
    if (!userHasStoreAccess(req.user, targetStore.id)) {
      return res.status(403).json({ error: 'Access denied: You do not have permission to create orders for this store location.' });
    }

    // Allow dates from today or up to 24 hours prior to account for local timezone offsets behind UTC
    const yesterdayDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const safeMinDate = yesterdayDate.toISOString().split('T')[0];
    const cleanPickupDate = (pickupDate || '').trim();
    if (cleanPickupDate) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanPickupDate)) {
        return res.status(400).json({ error: 'Invalid pickup date format. Expected YYYY-MM-DD.' });
      }
      if (cleanPickupDate < safeMinDate) {
        return res.status(400).json({ error: 'Pickup date cannot be in the past. Please select today or a future date.' });
      }
    }

    const validatedPayment = ALLOWED_PAYMENT_STATUSES.includes(paymentStatus) ? paymentStatus : 'unpaid';
    const isSupplierRequired = Boolean(requiresSupplierOrder);
    const supplierOrderStatus = isSupplierRequired ? 'pending' : 'not_needed';
    const status = isSupplierRequired ? 'pending_supplier' : 'ready_for_pickup';

    const shortCode = orderModel.getNextShortCode(workplaceId);
    const id = generateId('ord');
    const now = new Date().toISOString();
    // Derive audit attribution strictly from authenticated user
    const cleanCreator = (req.user.name || req.user.email || 'Staff').trim().substring(0, 50);

    const history = [
      {
        time: now,
        user: cleanCreator,
        note: `Order #${shortCode} created (${validatedPayment === 'paid' ? 'Paid' : 'Unpaid'})`
      }
    ];

    const newOrder = {
      id,
      workplaceId,
      storeId: targetStore.id,
      shortCode,
      customerName: cleanName,
      customerPhone: cleanPhone,
      items: cleanItems.substring(0, 3000),
      pickupDate: (pickupDate || '').trim().substring(0, 20),
      pickupTime: (pickupTime || '').trim().substring(0, 20),
      paymentStatus: validatedPayment,
      requiresSupplierOrder: isSupplierRequired ? 1 : 0,
      supplierOrderStatus,
      status,
      notes: (notes || '').trim().substring(0, 1000),
      createdBy: cleanCreator,
      createdAt: now,
      updatedAt: now,
      history: JSON.stringify(history)
    };

    const saved = orderModel.create(newOrder);
    broadcast('ORDER_CREATED', saved, workplaceId);
    res.status(201).json(saved);
  },

  updateOrder(req, res) {
    const { id } = req.params;
    const workplaceId = req.user.workplaceId;
    const current = orderModel.findByIdAndWorkplace(id, workplaceId);
    if (!current) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (!userHasStoreAccess(req.user, current.storeId)) {
      return res.status(403).json({ error: 'Access denied: You do not have permission to modify orders for this store location.' });
    }

    const updates = { ...req.body };

    // Validate enum fields if provided
    if (updates.status !== undefined && !ALLOWED_STATUSES.includes(updates.status)) {
      return res.status(400).json({ error: `Invalid order status. Allowed: ${ALLOWED_STATUSES.join(', ')}` });
    }
    if (updates.supplierOrderStatus !== undefined && !ALLOWED_SUPPLIER_STATUSES.includes(updates.supplierOrderStatus)) {
      return res.status(400).json({ error: `Invalid supplier order status. Allowed: ${ALLOWED_SUPPLIER_STATUSES.join(', ')}` });
    }
    if (updates.paymentStatus !== undefined && !ALLOWED_PAYMENT_STATUSES.includes(updates.paymentStatus)) {
      return res.status(400).json({ error: `Invalid payment status. Allowed: ${ALLOWED_PAYMENT_STATUSES.join(', ')}` });
    }

    const yesterdayDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const safeMinDate = yesterdayDate.toISOString().split('T')[0];
    if (updates.pickupDate !== undefined && updates.pickupDate !== null) {
      const cleanDate = String(updates.pickupDate).trim();
      if (cleanDate) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
          return res.status(400).json({ error: 'Invalid pickup date format. Expected YYYY-MM-DD.' });
        }
        if (cleanDate < safeMinDate) {
          return res.status(400).json({ error: 'Pickup date cannot be in the past. Please select today or a future date.' });
        }
      }
    }

    // Server-side RBAC: Only managers may modify supplier procurement workflow fields
    const isChangingRequiresSupplier =
      updates.requiresSupplierOrder !== undefined &&
      Boolean(updates.requiresSupplierOrder) !== Boolean(current.requiresSupplierOrder);
    const isChangingSupplierStatus =
      updates.supplierOrderStatus !== undefined &&
      updates.supplierOrderStatus !== current.supplierOrderStatus;

    if ((isChangingRequiresSupplier || isChangingSupplierStatus) && req.user.role !== 'manager') {
      return res.status(403).json({
        error: 'Access denied: Manager permissions required to modify supplier procurement status.'
      });
    }

    // Business rule state machine logic
    const targetRequiresSupplier = updates.requiresSupplierOrder !== undefined
      ? Boolean(updates.requiresSupplierOrder)
      : Boolean(current.requiresSupplierOrder);

    let targetSupplierStatus = updates.supplierOrderStatus !== undefined
      ? updates.supplierOrderStatus
      : current.supplierOrderStatus;

    let targetStatus = updates.status !== undefined
      ? updates.status
      : current.status;

    let targetPayment = updates.paymentStatus !== undefined
      ? updates.paymentStatus
      : current.paymentStatus;

    if (!targetRequiresSupplier) {
      targetSupplierStatus = 'not_needed';
      if (targetStatus === 'pending_supplier') {
        targetStatus = 'ready_for_pickup';
      }
    } else if (targetSupplierStatus === 'not_needed') {
      targetSupplierStatus = 'pending';
      if (targetStatus !== 'completed' && targetStatus !== 'cancelled') {
        targetStatus = 'pending_supplier';
      }
    }

    if (targetSupplierStatus === 'arrived' && targetStatus !== 'completed' && targetStatus !== 'cancelled') {
      targetStatus = 'ready_for_pickup';
    }

    if ((targetSupplierStatus === 'pending' || targetSupplierStatus === 'ordered') && current.supplierOrderStatus === 'arrived' && targetStatus !== 'completed' && targetStatus !== 'cancelled') {
      targetStatus = 'pending_supplier';
    }

    if (targetStatus === 'completed') {
      targetPayment = 'paid';
    }

    if (targetStatus === 'completed' && targetRequiresSupplier && targetSupplierStatus !== 'arrived') {
      return res.status(400).json({
        error: 'Cannot complete handover: Items have not yet arrived from the supplier.'
      });
    }

    // If storeId is being changed, verify target store belongs to workplace and user has access
    let targetStoreId = current.storeId;
    if (updates.storeId && updates.storeId !== current.storeId) {
      const targetStore = storeModel.findByIdAndWorkplace(updates.storeId, workplaceId);
      if (!targetStore) {
        return res.status(400).json({ error: 'Invalid store location target' });
      }
      if (!userHasStoreAccess(req.user, targetStore.id)) {
        return res.status(403).json({ error: 'Access denied: You do not have permission to reassign orders to this store location.' });
      }
      targetStoreId = targetStore.id;
    }

    if (updates.customerPhone !== undefined) {
      const updatePhone = String(updates.customerPhone).trim();
      if (!updatePhone || updatePhone.length < 3) {
        return res.status(400).json({ error: 'Valid Customer Phone is required' });
      }
      if (/[a-zA-Z]/.test(updatePhone)) {
        return res.status(400).json({ error: 'Phone number cannot contain extensions. Please provide a direct 10-digit phone number without extensions.' });
      }
      const updDigits = updatePhone.replace(/\D/g, '');
      if (updatePhone.startsWith('+1') || (updDigits.length === 11 && updDigits.startsWith('1'))) {
        if (updDigits.length !== 11) {
          return res.status(400).json({ error: 'North American phone numbers with country code 1 must have exactly 11 digits.' });
        }
      } else if (updatePhone.startsWith('+')) {
        if (updDigits.length < 7 || updDigits.length > 15) {
          return res.status(400).json({ error: 'International phone numbers must have between 7 and 15 digits.' });
        }
      } else if (updDigits.length !== 10) {
        return res.status(400).json({ error: 'Standard customer phone numbers must have exactly 10 digits without extensions.' });
      }
    }

    // Derive audit attribution strictly from authenticated user
    const user = (req.user.name || req.user.email || 'Staff').trim().substring(0, 50);
    const sanitizedUpdates = {
      ...updates,
      storeId: targetStoreId,
      status: targetStatus,
      supplierOrderStatus: targetSupplierStatus,
      paymentStatus: targetPayment
    };

    const historyEntries = buildHistoryDiff(current, sanitizedUpdates, user);

    const merged = {
      id,
      workplaceId,
      storeId: targetStoreId,
      customerName: updates.customerName !== undefined ? String(updates.customerName).trim().substring(0, 100) : current.customerName,
      customerPhone: updates.customerPhone !== undefined ? String(updates.customerPhone).trim().substring(0, 30) : current.customerPhone,
      items: updates.items !== undefined ? String(updates.items).trim().substring(0, 3000) : current.items,
      pickupDate: updates.pickupDate !== undefined ? String(updates.pickupDate || '').trim().substring(0, 20) : current.pickupDate,
      pickupTime: updates.pickupTime !== undefined ? String(updates.pickupTime || '').trim().substring(0, 20) : current.pickupTime,
      paymentStatus: targetPayment,
      requiresSupplierOrder: updates.requiresSupplierOrder !== undefined ? (updates.requiresSupplierOrder ? 1 : 0) : (current.requiresSupplierOrder ? 1 : 0),
      supplierOrderStatus: targetSupplierStatus,
      status: targetStatus,
      notes: updates.notes !== undefined ? String(updates.notes || '').trim().substring(0, 1000) : current.notes,
      updatedAt: new Date().toISOString(),
      deletedAt: current.deletedAt || null,
      deletedBy: current.deletedBy || '',
      history: JSON.stringify(historyEntries)
    };

    const updated = orderModel.update(merged);

    broadcast('ORDER_UPDATED', updated, workplaceId);
    res.json(updated);
  },

  deleteOrder(req, res) {
    const { id } = req.params;
    const workplaceId = req.user.workplaceId;
    const current = orderModel.findByIdAndWorkplace(id, workplaceId);
    if (!current) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (!userHasStoreAccess(req.user, current.storeId)) {
      return res.status(403).json({ error: 'Access denied: You do not have permission to delete orders for this store location.' });
    }

    if (current.deletedAt) {
      return res.json({
        success: true,
        archived: true,
        message: 'Order is already in the archived folder.',
        order: current
      });
    }

    const now = new Date().toISOString();
    const user = (req.user.name || req.user.email || 'Team Member').trim().substring(0, 50);

    const history = Array.isArray(current.history) ? [...current.history] : [];
    history.push({
      time: now,
      user,
      note: 'Order deleted and moved to Archived folder (auto-purges in 30 days)'
    });

    const archivedOrder = orderModel.softDelete(id, workplaceId, user, history);

    // Broadcast WebSocket event: ORDER_ARCHIVED with full order data
    broadcast('ORDER_ARCHIVED', archivedOrder, workplaceId);

    res.json({
      success: true,
      archived: true,
      message: 'Order moved to Archived folder. It will be permanently removed after 30 days.',
      order: archivedOrder
    });
  },

  restoreOrder(req, res) {
    const { id } = req.params;
    const workplaceId = req.user.workplaceId;
    const current = orderModel.findByIdAndWorkplace(id, workplaceId);
    if (!current) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (!userHasStoreAccess(req.user, current.storeId)) {
      return res.status(403).json({ error: 'Access denied: You do not have permission to restore orders for this store location.' });
    }

    if (!current.deletedAt) {
      return res.status(400).json({ error: 'Order is not in the archived folder' });
    }

    const now = new Date().toISOString();
    const user = (req.user.name || req.user.email || 'Team Member').trim().substring(0, 50);

    const history = Array.isArray(current.history) ? [...current.history] : [];
    history.push({
      time: now,
      user,
      note: 'Order restored from Archived folder'
    });

    const restoredOrder = orderModel.restore(id, workplaceId, history);

    // Broadcast WebSocket event: ORDER_RESTORED
    broadcast('ORDER_RESTORED', restoredOrder, workplaceId);

    res.json({
      success: true,
      restored: true,
      message: 'Order restored successfully.',
      order: restoredOrder
    });
  },

  purgeOrders(req, res) {
    const purgedCount = orderModel.purgeExpired(req.user.workplaceId);
    res.json({ success: true, purgedCount });
  }
};

module.exports = orderController;
