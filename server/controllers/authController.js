const memberModel = require('../models/memberModel');
const storeModel = require('../models/storeModel');
const workplaceModel = require('../models/workplaceModel');
const emailService = require('../services/emailService');
const {
  DUMMY_HASH,
  hashPassword,
  verifyPassword,
  createSessionToken,
  generateId,
  checkRateLimit,
  recordFailedAttempt,
  resetFailedAttempts,
  sanitizeUser,
  sanitizeMember
} = require('../services/authService');
const { broadcast } = require('../services/websocketService');

async function deleteClerkUserByEmail(email) {
  const secret = process.env.CLERK_SECRET_KEY;
  if (!secret || !email) return;
  try {
    const listRes = await fetch(`https://api.clerk.com/v1/users?email_address=${encodeURIComponent(email)}`, {
      headers: { Authorization: `Bearer ${secret}` }
    });
    if (!listRes.ok) return;
    const users = await listRes.json();
    if (Array.isArray(users) && users.length > 0) {
      for (const u of users) {
        await fetch(`https://api.clerk.com/v1/users/${u.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${secret}` }
        });
      }
    }
  } catch (err) {
    console.warn('Clerk user delete error:', err.message);
  }
}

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

    if (password.length < 15) {
      return res.status(400).json({ error: 'Password must be at least 15 characters long' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = memberModel.findByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const now = new Date().toISOString();
    const memberId = generateId('mem');
    const workplaceId = generateId('wp');

    // 1. Create isolated Workplace for this new self-registered manager
    const workplace = {
      id: workplaceId,
      name: (workplaceName || `${name.trim()}'s Workplace`).trim(),
      createdBy: memberId,
      createdAt: now
    };
    workplaceModel.create(workplace);

    // 2. Create initial Store Location scoped to this workplace
    let assignedStoreId = 'all';
    const storeName = initialStoreName.trim() || 'Main Location';
    const storeCode = (initialStoreCode.trim() || storeName.substring(0, 4)).toUpperCase();
    const storeId = generateId('store');
    const store = {
      id: storeId,
      workplaceId,
      name: storeName,
      locationCode: storeCode,
      address: (initialStoreAddress || '').trim(),
      phone: (initialStorePhone || '').trim(),
      createdBy: memberId,
      createdAt: now
    };
    storeModel.create(store);
    assignedStoreId = storeId;
    broadcast('STORE_CREATED', store, workplaceId);

    // 3. Create Manager Member scoped to this workplace
    const passwordHash = hashPassword(password);
    const newMember = {
      id: memberId,
      workplaceId,
      clerkUserId: '',
      email: cleanEmail,
      name: name.trim(),
      role: 'manager',
      storeId: 'all',
      status: 'active',
      passwordHash,
      createdBy: memberId,
      createdAt: now,
      emailVerified: 1
    };

    memberModel.create(newMember);
    broadcast('STAFF_ADDED', sanitizeMember(newMember), workplaceId);

    const token = createSessionToken({
      userId: newMember.id,
      email: newMember.email,
      role: 'manager',
      workplaceId
    });

    res.status(201).json({
      user: sanitizeUser(newMember, workplace.name),
      token
    });
  },

  async login(req, res) {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const clientIp = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    const rateLimitKey = `${clientIp}:${cleanEmail}`;

    // 1. Brute-force rate limiting check
    const { limited, remainingSec } = checkRateLimit(rateLimitKey);
    if (limited) {
      return res.status(429).json({
        error: `Too many failed login attempts. Please wait ${remainingSec} seconds before trying again.`
      });
    }

    const member = memberModel.findByEmail(cleanEmail);
    if (!member) {
      // 2. Timing attack mitigation
      verifyPassword(password, DUMMY_HASH);
      recordFailedAttempt(rateLimitKey);
      return res.status(401).json({ error: 'No account found with this email' });
    }

    // 3. Status check: ensure deactivated staff cannot log in
    if (member.status && member.status !== 'active') {
      return res.status(403).json({ error: 'This account has been deactivated. Please contact your manager.' });
    }

    // 4. Require explicit password hash
    if (!member.passwordHash) {
      recordFailedAttempt(rateLimitKey);
      return res.status(401).json({
        error: 'No local password set for this account. Please sign in with Clerk or reset your password.'
      });
    }

    const isValid = verifyPassword(password, member.passwordHash);
    if (!isValid) {
      recordFailedAttempt(rateLimitKey);
      return res.status(401).json({ error: 'Incorrect password. Please try again.' });
    }

    // 4b. Email verification check for team members onboarded by a manager
    if (member.emailVerified === 0) {
      resetFailedAttempts(rateLimitKey);
      await emailService.sendVerificationCode(member.email, member.name);
      return res.json({
        requiresVerification: true,
        email: member.email,
        name: member.name,
        message: 'Your email address must be verified before signing in. A 6-digit verification code has been sent to your email.'
      });
    }

    // Login successful
    resetFailedAttempts(rateLimitKey);
    const workplace = workplaceModel.findById(member.workplaceId);
    const token = createSessionToken({
      userId: member.id,
      email: member.email,
      role: member.role,
      workplaceId: member.workplaceId,
      storeId: member.storeId
    });

    res.json({
      user: sanitizeUser(member, workplace ? workplace.name : 'OrderHub'),
      token
    });
  },

  clerkResetPassword(req, res) {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) {
      return res.status(400).json({ error: 'Email and new password are required' });
    }

    if (newPassword.length < 15) {
      return res.status(400).json({ error: 'New password must be at least 15 characters long' });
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
    const { email, name, role } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    let member = memberModel.findByEmail(cleanEmail);

    // CASE 1: Member already exists (either previously registered or invited by a manager)
    if (member) {
      if (member.status !== 'active') {
        member.status = 'active';
        memberModel.update(member);
      }
      // Since Clerk authenticates with verified email, mark verified
      if (member.emailVerified === 0) {
        memberModel.setEmailVerified(member.id, 1);
        member.emailVerified = 1;
        broadcast('STAFF_UPDATED', sanitizeMember(member), member.workplaceId);
      }
      const workplace = workplaceModel.findById(member.workplaceId);
      const token = createSessionToken({
        userId: member.id,
        email: member.email,
        role: member.role,
        workplaceId: member.workplaceId,
        storeId: member.storeId
      });

      return res.json({
        exists: true,
        member: sanitizeUser(member, workplace ? workplace.name : 'OrderHub'),
        token
      });
    }

    // CASE 2: New user signing up on their own
    // As per requirement: Every new user that signs up on their own is a manager,
    // with their own isolated workplace & store, unable to see other managers/users.
    const now = new Date().toISOString();
    const memberId = generateId('mem');
    const workplaceId = generateId('wp');
    const memberName = (name || cleanEmail.split('@')[0]).trim();

    // Create isolated workplace
    const workplace = {
      id: workplaceId,
      name: `${memberName}'s Workplace`,
      createdBy: memberId,
      createdAt: now
    };
    workplaceModel.create(workplace);

    // Create initial store for this workplace
    const storeId = generateId('store');
    const defaultStore = {
      id: storeId,
      workplaceId,
      name: 'Main Location',
      locationCode: 'MAIN',
      address: '',
      phone: '',
      createdBy: memberId,
      createdAt: now
    };
    storeModel.create(defaultStore);
    broadcast('STORE_CREATED', defaultStore, workplaceId);

    // Create member as manager in their own workplace
    const newMember = {
      id: memberId,
      workplaceId,
      clerkUserId: '',
      email: cleanEmail,
      name: memberName,
      role: 'manager',
      storeId: 'all',
      status: 'active',
      passwordHash: '',
      createdBy: memberId,
      createdAt: now,
      emailVerified: 1
    };
    memberModel.create(newMember);
    broadcast('STAFF_ADDED', sanitizeMember(newMember), workplaceId);

    const token = createSessionToken({
      userId: newMember.id,
      email: newMember.email,
      role: 'manager',
      workplaceId,
      storeId: 'all'
    });

    return res.json({
      exists: true,
      provisioned: true,
      member: sanitizeUser(newMember, workplace.name),
      token
    });
  },

  async deleteAccount(req, res) {
    const { email } = req.body || {};
    const queryEmail = req.query.email;
    const headerEmail = req.headers['x-user-email'];
    const targetEmail = (email || queryEmail || headerEmail || '').trim().toLowerCase();

    if (!targetEmail) {
      return res.status(400).json({ error: 'Email is required to delete account' });
    }

    const member = memberModel.findByEmail(targetEmail);
    if (!member) {
      return res.json({ success: true, message: 'Account already removed or does not exist' });
    }

    // Safety rule: check managers within the SAME workplace
    const workplaceMembers = memberModel.findByWorkplace(member.workplaceId);
    const workplaceManagers = workplaceMembers.filter((m) => m.role === 'manager');
    if (member.role === 'manager' && workplaceManagers.length <= 1 && workplaceMembers.length > 1) {
      return res.status(400).json({
        error: 'Cannot delete the only manager while other staff members exist in your workplace. Please promote another team member to manager first.'
      });
    }

    // Permanently remove from database
    memberModel.deleteByEmail(targetEmail);

    // Permanently remove from Clerk cloud via Admin API
    await deleteClerkUserByEmail(targetEmail);

    // Broadcast instant session termination to all open tabs of this workplace
    broadcast('MEMBER_DELETED', { id: member.id, email: targetEmail }, member.workplaceId);
    broadcast('STAFF_REMOVED', { id: member.id, email: targetEmail }, member.workplaceId);

    return res.json({
      success: true,
      deletedEmail: targetEmail,
      message: 'Account permanently removed from workplace database'
    });
  },

  async verifyEmail(req, res) {
    const { email, code, clerkUserId } = req.body || {};
    if (!email || !code) {
      return res.status(400).json({ error: 'Email and verification code are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = String(code).trim();

    const member = memberModel.findByEmail(cleanEmail);
    if (!member) {
      return res.status(404).json({ error: 'Account not found. Please contact your manager.' });
    }

    if (member.status && member.status !== 'active') {
      return res.status(403).json({ error: 'This account has been deactivated. Please contact your manager.' });
    }

    let isVerified = false;

    // 1. If verified via Clerk, confirm with Clerk Backend API
    if (clerkUserId && process.env.CLERK_SECRET_KEY) {
      try {
        const { createClerkClient } = require('@clerk/express');
        const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
        const clerkUser = await clerkClient.users.getUser(clerkUserId);
        const hasVerifiedEmail = clerkUser?.emailAddresses?.some(
          (ea) => ea.emailAddress.toLowerCase() === cleanEmail && ea.verification?.status === 'verified'
        );
        if (hasVerifiedEmail) {
          isVerified = true;
          memberModel.setClerkUserId(member.id, clerkUserId);
          member.clerkUserId = clerkUserId;
        }
      } catch (clerkErr) {
        console.warn('Clerk backend verification verification notice:', clerkErr.message || clerkErr);
      }
    }

    // 2. If not verified via Clerk, check local emailService OTP
    if (!isVerified) {
      const verifyResult = emailService.verifyCode(cleanEmail, cleanCode);
      if (verifyResult.success) {
        isVerified = true;
      }
    }

    if (!isVerified) {
      return res.status(400).json({ error: 'Invalid verification code. Please check your email and try again.' });
    }

    // Mark email as verified in database
    memberModel.setEmailVerified(member.id, 1);
    member.emailVerified = 1;

    // Broadcast instant update to all manager/staff tabs in this workplace
    broadcast('STAFF_UPDATED', sanitizeMember(member), member.workplaceId);

    // Issue session token and log user in immediately
    const workplace = workplaceModel.findById(member.workplaceId);
    const token = createSessionToken({
      userId: member.id,
      email: member.email,
      role: member.role,
      workplaceId: member.workplaceId,
      storeId: member.storeId
    });

    res.json({
      success: true,
      user: sanitizeUser(member, workplace ? workplace.name : 'OrderHub'),
      token
    });
  },

  async resendEmailVerification(req, res) {
    const { email } = req.body || {};
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const member = memberModel.findByEmail(cleanEmail);
    if (!member) {
      return res.status(404).json({ error: 'Account not found with this email' });
    }

    if (member.emailVerified === 1) {
      return res.status(400).json({ error: 'This email is already verified. Please sign in.' });
    }

    await emailService.sendVerificationCode(member.email, member.name);

    res.json({
      success: true,
      message: `A fresh 6-digit verification code was sent to ${member.email}.`,
      email: member.email
    });
  },

  verifySession(req, res) {
    const { email } = req.body || {};
    if (!email) {
      return res.status(400).json({ active: false, error: 'Email required' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const member = memberModel.findByEmail(cleanEmail);
    if (!member || member.status !== 'active' || member.emailVerified === 0) {
      return res.status(401).json({ active: false, error: 'Account does not exist, is inactive, or requires verification' });
    }
    const workplace = workplaceModel.findById(member.workplaceId);
    return res.json({
      active: true,
      member: sanitizeUser(member, workplace ? workplace.name : 'OrderHub')
    });
  }
};

module.exports = authController;
