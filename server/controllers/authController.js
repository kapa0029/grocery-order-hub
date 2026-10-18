const memberModel = require('../models/memberModel');
const storeModel = require('../models/storeModel');
const { MANAGER_PIN, hashPassword, verifyPassword, generateToken, generateId } = require('../services/authService');
const { broadcast } = require('../services/websocketService');

const authController = {
  register(req, res) {
    const {
      email,
      password,
      name,
      workplaceName = '',
      initialStoreName = '',
      initialStoreCode = '',
      initialStoreAddress = '',
      initialStorePhone = ''
    } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    if (password.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = memberModel.findByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const now = new Date().toISOString();
    let assignedStoreId = 'all';

    if (initialStoreName.trim()) {
      const storeId = generateId('store');
      const code = (initialStoreCode.trim() || initialStoreName.trim().substring(0, 4)).toUpperCase();
      const store = {
        id: storeId,
        name: initialStoreName.trim(),
        locationCode: code,
        address: (initialStoreAddress || '').trim(),
        phone: (initialStorePhone || '').trim(),
        createdAt: now
      };
      storeModel.create(store);
      broadcast('STORE_CREATED', store);
      assignedStoreId = storeId;
    }

    const memberId = generateId('mem');
    const passwordHash = hashPassword(password);

    const newMember = {
      id: memberId,
      clerkUserId: '',
      email: cleanEmail,
      name: name.trim(),
      role: 'manager',
      storeId: 'all',
      status: 'active',
      passwordHash,
      createdAt: now
    };

    memberModel.create(newMember);
    broadcast('STAFF_ADDED', newMember);

    const token = generateToken('auth');
    res.status(201).json({
      user: {
        id: newMember.id,
        email: newMember.email,
        name: newMember.name,
        role: 'manager',
        storeId: assignedStoreId !== 'all' ? assignedStoreId : 'all',
        workplaceName: workplaceName.trim() || ''
      },
      token
    });
  },

  login(req, res) {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const member = memberModel.findByEmail(cleanEmail);
    if (!member) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (member.passwordHash) {
      const isValid = verifyPassword(password, member.passwordHash);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
    } else {
      const updatedHash = hashPassword(password);
      memberModel.updatePassword(member.id, updatedHash);
    }

    const token = generateToken('auth');
    res.json({
      user: {
        id: member.id,
        email: member.email,
        name: member.name,
        role: member.role,
        storeId: member.storeId
      },
      token
    });
  },

  verifyManagerPin(req, res) {
    const { pin } = req.body;
    if (!pin) {
      return res.status(400).json({ success: false, error: 'PIN required' });
    }

    if (String(pin).trim() === String(MANAGER_PIN).trim()) {
      const token = generateToken('mgr');
      return res.json({ success: true, token, role: 'manager' });
    }

    return res.status(401).json({ success: false, error: 'Incorrect Manager PIN' });
  },

  resetManagerPassword(req, res) {
    const { email, recoveryPin, newPassword } = req.body;
    if (!email || !recoveryPin || !newPassword) {
      return res.status(400).json({ error: 'Email, recovery PIN, and new password are required' });
    }

    if (String(recoveryPin).trim() !== String(MANAGER_PIN).trim()) {
      return res.status(401).json({ error: 'Incorrect Emergency Recovery PIN. Default is 3636.' });
    }

    if (newPassword.length < 4) {
      return res.status(400).json({ error: 'New password must be at least 4 characters' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const member = memberModel.findByEmail(cleanEmail);
    if (!member) {
      return res.status(404).json({ error: 'No account found with this email' });
    }

    const passwordHash = hashPassword(newPassword);
    memberModel.updatePassword(member.id, passwordHash);

    res.json({ success: true, message: 'Password updated successfully! You can now sign in.' });
  },

  clerkResetPassword(req, res) {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) {
      return res.status(400).json({ error: 'Email and new password are required' });
    }

    if (newPassword.length < 4) {
      return res.status(400).json({ error: 'New password must be at least 4 characters' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const member = memberModel.findByEmail(cleanEmail);
    if (member) {
      const passwordHash = hashPassword(newPassword);
      memberModel.updatePassword(member.id, passwordHash);
      return res.json({ success: true, message: 'Password synchronized with workplace database.' });
    }

    return res.json({ success: true, message: 'Password reset verified via Clerk.' });
  },

  memberLookup(req, res) {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email required' });
    }

    const member = memberModel.findByEmail(email.trim().toLowerCase());
    if (member) {
      return res.json({
        exists: true,
        member: {
          id: member.id,
          email: member.email,
          name: member.name,
          role: member.role,
          storeId: member.storeId,
          status: member.status
        }
      });
    }

    return res.json({
      exists: false,
      member: {
        email: email.trim().toLowerCase(),
        name: email.split('@')[0],
        role: 'staff',
        storeId: 'all',
        status: 'pending'
      }
    });
  }
};

module.exports = authController;
