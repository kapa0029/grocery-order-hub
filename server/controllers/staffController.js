const memberModel = require('../models/memberModel');
const { hashPassword, generateId } = require('../services/authService');
const { broadcast } = require('../services/websocketService');

const staffController = {
  getStaff(req, res) {
    const { storeId } = req.query;
    const rows = storeId && storeId !== 'all'
      ? memberModel.findByStore(storeId)
      : memberModel.findAll();

    res.json(rows.map(({ passwordHash, ...rest }) => rest));
  },

  createStaff(req, res) {
    const { email, name, role = 'staff', storeId = 'all', password } = req.body;
    if (!email || !name) {
      return res.status(400).json({ error: 'Name and Email are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = memberModel.findByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'A staff member with this email already exists' });
    }

    const assignedPassword = password?.trim() || Math.random().toString(36).substring(2, 8);
    const passwordHash = hashPassword(assignedPassword);
    const id = generateId('mem');

    const member = {
      id,
      clerkUserId: '',
      email: cleanEmail,
      name: name.trim(),
      role: role === 'manager' ? 'manager' : 'staff',
      storeId: storeId || 'all',
      status: 'active',
      passwordHash,
      createdAt: new Date().toISOString()
    };

    memberModel.create(member);

    const { passwordHash: _, ...safeMember } = member;
    broadcast('STAFF_ADDED', safeMember);
    res.status(201).json({
      ...safeMember,
      assignedPassword
    });
  },

  deleteStaff(req, res) {
    const { id } = req.params;
    memberModel.delete(id);
    broadcast('STAFF_REMOVED', { id });
    res.json({ success: true, deletedId: id });
  },

  resetPassword(req, res) {
    const { id } = req.params;
    const { newPassword } = req.body || {};
    const member = memberModel.findById(id);
    if (!member) {
      return res.status(404).json({ error: 'Team member not found' });
    }

    const assignedPassword = newPassword?.trim() || Math.random().toString(36).substring(2, 8);
    const passwordHash = hashPassword(assignedPassword);
    memberModel.updatePassword(id, passwordHash);

    res.json({
      success: true,
      memberId: id,
      name: member.name,
      email: member.email,
      assignedPassword
    });
  }
};

module.exports = staffController;
