const memberModel = require('../models/memberModel');
const storeModel = require('../models/storeModel');
const { hashPassword, generateId, sanitizeMember, parseStoreIds, userHasStoreAccess, formatStoreIds } = require('../services/authService');
const emailService = require('../services/emailService');
const { broadcast } = require('../services/websocketService');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const staffController = {
  getStaff(req, res) {
    if (req.user.role !== 'manager') {
      return res.status(403).json({ error: 'Access denied: Manager permissions required to view team directory.' });
    }
    const workplaceId = req.user.workplaceId;
    if (!workplaceId) {
      return res.json([]);
    }

    const { storeId } = req.query;
    const allRows = memberModel.findByWorkplace(workplaceId);
    const rows = storeId && storeId !== 'all'
      ? allRows.filter((m) => userHasStoreAccess(m, storeId))
      : allRows;

    res.json(rows.map(sanitizeMember));
  },

  async createStaff(req, res) {
    const { email, name, role = 'staff', storeId = 'all', password } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanName = (name || '').trim();

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail) || cleanEmail.length > 254) {
      return res.status(400).json({ error: 'A valid email address is required' });
    }
    if (!cleanName || cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({ error: 'Name is required (2-100 characters)' });
    }

    const workplaceId = req.user.workplaceId;

    // Check if email already exists
    const existing = memberModel.findByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'A team member with this email already exists' });
    }

    if (!password || typeof password !== 'string' || password.trim().length < 15 || password.trim().length > 256) {
      return res.status(400).json({ error: 'Password is required and must be between 15 and 256 characters long' });
    }

    // Verify assigned store location(s) belong to this workplace
    const inputStoreId = req.body.storeIds !== undefined ? req.body.storeIds : storeId;
    const requestedStoreIds = parseStoreIds(inputStoreId);
    let validStoreId = 'all';

    if (!requestedStoreIds.includes('all')) {
      for (const sId of requestedStoreIds) {
        const store = storeModel.findByIdAndWorkplace(sId, workplaceId);
        if (!store) {
          return res.status(400).json({ error: 'Invalid store location selection' });
        }
      }
      validStoreId = formatStoreIds(requestedStoreIds);
    }

    const cleanPassword = password.trim();
    const passwordHash = hashPassword(cleanPassword);
    const id = generateId('mem');

    const member = {
      id,
      workplaceId,
      clerkUserId: '',
      email: cleanEmail,
      name: cleanName,
      role: role === 'manager' ? 'manager' : 'staff',
      storeId: validStoreId,
      status: 'active',
      passwordHash,
      createdBy: req.user.id,
      createdAt: new Date().toISOString(),
      emailVerified: 0 // New team members onboarded by a manager must verify their email before sign-in
    };

    memberModel.create(member);

    // Generate and dispatch initial verification code to team member's email
    await emailService.sendVerificationCode(cleanEmail, cleanName);

    const safeMember = sanitizeMember(member);
    broadcast('STAFF_ADDED', safeMember, workplaceId);
    res.status(201).json(safeMember);
  },

  updateStaff(req, res) {
    const { id } = req.params;
    const workplaceId = req.user.workplaceId;
    const { role, storeId, name, status } = req.body;

    // Look up strictly within the manager's own workplace
    const member = memberModel.findByIdAndWorkplace(id, workplaceId);
    if (!member) {
      return res.status(404).json({ error: 'Team member not found in your workplace' });
    }

    // Role validation
    let targetRole = member.role;
    if (role !== undefined) {
      if (role !== 'manager' && role !== 'staff') {
        return res.status(400).json({ error: 'Invalid access role. Must be "manager" or "staff".' });
      }

      // Safety rule: Never demote the only active manager in the workplace
      if (member.role === 'manager' && role === 'staff') {
        const workplaceManagers = memberModel
          .findByWorkplace(workplaceId)
          .filter((m) => m.role === 'manager' && (m.status || 'active') === 'active');
        if (workplaceManagers.length <= 1) {
          return res.status(400).json({
            error: 'Cannot demote the only manager in your workplace. Please promote another team member to manager first.'
          });
        }
      }
      targetRole = role;
    }

    // Store assignment validation
    let targetStoreId = member.storeId;
    const inputStoreId = req.body.storeIds !== undefined ? req.body.storeIds : storeId;
    if (inputStoreId !== undefined) {
      const requestedStoreIds = parseStoreIds(inputStoreId);
      if (requestedStoreIds.includes('all')) {
        targetStoreId = 'all';
      } else {
        for (const sId of requestedStoreIds) {
          const store = storeModel.findByIdAndWorkplace(sId, workplaceId);
          if (!store) {
            return res.status(400).json({ error: 'Invalid store location selection' });
          }
        }
        targetStoreId = formatStoreIds(requestedStoreIds);
      }
    }

    // Name validation (optional update)
    let targetName = member.name;
    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (!cleanName || cleanName.length < 2 || cleanName.length > 100) {
        return res.status(400).json({ error: 'Name must be between 2 and 100 characters' });
      }
      targetName = cleanName;
    }

    // Status validation (optional update)
    let targetStatus = member.status || 'active';
    if (status !== undefined) {
      if (status !== 'active' && status !== 'inactive') {
        return res.status(400).json({ error: 'Invalid status. Must be "active" or "inactive".' });
      }
      if (member.id === req.user.id && status === 'inactive') {
        return res.status(400).json({ error: 'Cannot deactivate your own account.' });
      }
      if (member.role === 'manager' && status === 'inactive') {
        const activeManagers = memberModel
          .findByWorkplace(workplaceId)
          .filter((m) => m.role === 'manager' && (m.status || 'active') === 'active');
        if (activeManagers.length <= 1) {
          return res.status(400).json({
            error: 'Cannot deactivate the only active manager in your workplace.'
          });
        }
      }
      targetStatus = status;
    }

    // Perform database update
    memberModel.update({
      id: member.id,
      name: targetName,
      role: targetRole,
      storeId: targetStoreId,
      status: targetStatus
    });

    const updated = memberModel.findByIdAndWorkplace(id, workplaceId);
    const safeMember = sanitizeMember(updated);

    // Broadcast instant update across active WebSocket clients in this workplace
    broadcast('STAFF_UPDATED', safeMember, workplaceId);

    res.json(safeMember);
  },

  deleteStaff(req, res) {
    const { id } = req.params;
    const workplaceId = req.user.workplaceId;

    // Look up strictly within the manager's own workplace
    const member = memberModel.findByIdAndWorkplace(id, workplaceId);
    if (!member) {
      return res.status(404).json({ error: 'Team member not found in your workplace' });
    }

    if (member.id === req.user.id) {
      return res.status(400).json({ error: 'Cannot remove your own account from the team directory.' });
    }

    // Safety rule: Never delete the last manager account in this workplace
    if (member.role === 'manager') {
      const workplaceManagers = memberModel.findByWorkplace(workplaceId).filter((m) => m.role === 'manager');
      if (workplaceManagers.length <= 1) {
        return res.status(400).json({
          error: 'Cannot remove the only manager account in your workplace. Promote another team member first.'
        });
      }
    }

    memberModel.deleteByIdAndWorkplace(id, workplaceId);
    broadcast('STAFF_REMOVED', { id, email: member.email }, workplaceId);
    broadcast('MEMBER_DELETED', { id, email: member.email }, workplaceId);
    res.json({ success: true, deletedId: id });
  }
};

module.exports = staffController;
