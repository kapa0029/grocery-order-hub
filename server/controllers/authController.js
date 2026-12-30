const { createClerkClient } = require('@clerk/express');
const memberModel = require('../models/memberModel');
const storeModel = require('../models/storeModel');
const workplaceModel = require('../models/workplaceModel');
const emailService = require('../services/emailService');
const { getSafeClerkAuth } = require('../middleware/authMiddleware');
const {
  DUMMY_HASH,
  hashPassword,
  verifyPassword,
  createSessionToken,
  generateId,
  checkRateLimit,
  recordFailedAttempt,
  resetFailedAttempts,
  consumeRateLimit,
  sanitizeUser,
  sanitizeMember,
  sanitizeStore
} = require('../services/authService');
const { broadcast } = require('../services/websocketService');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function getVerifiedClerkUser(req) {
  const secret = process.env.CLERK_SECRET_KEY;
  if (!secret) return null;

  const clerkAuth = getSafeClerkAuth(req);
  if (!clerkAuth || !clerkAuth.userId) return null;

  try {
    const clerkClient = createClerkClient({ secretKey: secret });
    const clerkUser = await clerkClient.users.getUser(clerkAuth.userId);
    if (!clerkUser) return null;

    const emailEntries = Array.isArray(clerkUser.emailAddresses) ? clerkUser.emailAddresses : [];
    const verifiedEntries = emailEntries.filter((ea) => ea.verification?.status === 'verified');
    const verifiedEmails = verifiedEntries.map((ea) => ea.emailAddress.trim().toLowerCase());

    const primaryEntry =
      verifiedEntries.find((ea) => ea.id === clerkUser.primaryEmailAddressId) ||
      verifiedEntries[0] ||
      null;

    const fullName = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ').trim() ||
      clerkUser.username ||
      '';

    return {
      userId: clerkUser.id,
      primaryEmail: primaryEntry ? primaryEntry.emailAddress.trim().toLowerCase() : '',
      verifiedEmails,
      fullName
    };
  } catch (err) {
    console.warn('Clerk backend user lookup error:', err.message || err);
    return null;
  }
}

async function deleteClerkUser(clerkUserId, email) {
  const secret = process.env.CLERK_SECRET_KEY;
  if (!secret) return;
  try {
    if (clerkUserId) {
      const delRes = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(clerkUserId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${secret}` }
      });
      if (delRes.ok) return;
    }
    if (!email) return;
    const listRes = await fetch(`https://api.clerk.com/v1/users?email_address=${encodeURIComponent(email)}`, {
      headers: { Authorization: `Bearer ${secret}` }
    });
    if (!listRes.ok) return;
    const users = await listRes.json();
    if (Array.isArray(users) && users.length > 0) {
      for (const u of users) {
        await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(u.id)}`, {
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
  async register(req, res) {
    const clientIp = req.ip || 'unknown';
    const ipLimit = consumeRateLimit(`register:${clientIp}`, 10, 15 * 60 * 1000);
    if (ipLimit.limited) {
      return res.status(429).json({
        error: `Too many registration attempts. Please wait ${ipLimit.remainingSec} seconds before trying again.`
      });
    }

    const {
      email,
      password,
      name,
      workplaceName = '',
      initialStoreName = '',
      initialStoreCode = '',
      initialStoreAddress = '',
      initialStorePhone = ''
    } = req.body || {};

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanName = String(name).trim();
    if (!EMAIL_REGEX.test(cleanEmail) || cleanEmail.length > 254) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({ error: 'Name must be between 2 and 100 characters' });
    }
    if (typeof password !== 'string' || password.length < 15 || password.length > 256) {
      return res.status(400).json({ error: 'Password must be between 15 and 256 characters long' });
    }

    const existing = memberModel.findByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    // Bind Clerk user ID only if a verified Clerk session matches this email
    let verifiedClerkUserId = '';
    const clerkUser = await getVerifiedClerkUser(req);
    if (clerkUser && clerkUser.verifiedEmails.includes(cleanEmail)) {
      verifiedClerkUserId = clerkUser.userId;
    }

    const now = new Date().toISOString();
    const memberId = generateId('mem');
    const workplaceId = generateId('wp');

    // 1. Create isolated Workplace for this new self-registered manager
    const workplace = {
      id: workplaceId,
      name: (String(workplaceName || '').trim() || `${cleanName}'s Workplace`).substring(0, 100),
      createdBy: memberId,
      createdAt: now
    };
    workplaceModel.create(workplace);

    // 2. Create initial Store Location scoped to this workplace
    const storeName = (String(initialStoreName || '').trim() || 'Main Location').substring(0, 100);
    const storeCode = (String(initialStoreCode || '').trim() || storeName.substring(0, 4)).toUpperCase().substring(0, 12);
    const storeId = generateId('store');
    const store = {
      id: storeId,
      workplaceId,
      name: storeName,
      locationCode: storeCode,
      address: String(initialStoreAddress || '').trim().substring(0, 200),
      phone: String(initialStorePhone || '').trim().substring(0, 30),
      createdBy: memberId,
      createdAt: now
    };
    storeModel.create(store);
    broadcast('STORE_CREATED', sanitizeStore(store), workplaceId);

    // 3. Create Manager Member scoped to this workplace
    const passwordHash = hashPassword(password);
    const newMember = {
      id: memberId,
      workplaceId,
      clerkUserId: verifiedClerkUserId,
      email: cleanEmail,
      name: cleanName,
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
    const { email, password } = req.body || {};
    if (!email || !password || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const clientIp = req.ip || 'unknown';
    const rateLimitKey = `${clientIp}:${cleanEmail}`;

    // 1. Per-IP spray protection & per-account brute-force rate limiting
    const ipLimit = consumeRateLimit(`login-ip:${clientIp}`, 30, 15 * 60 * 1000);
    if (ipLimit.limited) {
      return res.status(429).json({
        error: `Too many login attempts from this network. Please wait ${ipLimit.remainingSec} seconds before trying again.`
      });
    }

    const { limited, remainingSec } = checkRateLimit(rateLimitKey);
    if (limited) {
      return res.status(429).json({
        error: `Too many failed login attempts. Please wait ${remainingSec} seconds before trying again.`
      });
    }

    const member = memberModel.findByEmail(cleanEmail);
    if (!member || !member.passwordHash) {
      // Timing attack mitigation + uniform error to prevent email enumeration
      verifyPassword(password, DUMMY_HASH);
      recordFailedAttempt(rateLimitKey);
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isValid = verifyPassword(password, member.passwordHash);
    if (!isValid) {
      recordFailedAttempt(rateLimitKey);
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Check deactivation only after password verification
    if (member.status && member.status !== 'active') {
      return res.status(403).json({ error: 'This account has been deactivated. Please contact your manager.' });
    }

    // Email verification check for team members onboarded by a manager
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

  async clerkResetPassword(req, res) {
    const clerkUser = await getVerifiedClerkUser(req);
    if (!clerkUser || !clerkUser.primaryEmail) {
      return res.status(401).json({ error: 'Verified Clerk session is required to synchronize password.' });
    }

    const { email, newPassword } = req.body || {};
    if (!newPassword || typeof newPassword !== 'string') {
      return res.status(400).json({ error: 'New password is required' });
    }

    if (newPassword.length < 15 || newPassword.length > 256) {
      return res.status(400).json({ error: 'New password must be between 15 and 256 characters long' });
    }

    const requestedEmail = email ? String(email).trim().toLowerCase() : clerkUser.primaryEmail;
    if (!clerkUser.verifiedEmails.includes(requestedEmail)) {
      return res.status(403).json({ error: 'Email does not match the verified Clerk account.' });
    }

    const member = memberModel.findByClerkUserId(clerkUser.userId) || memberModel.findByEmail(requestedEmail);
    if (member) {
      if (member.status && member.status !== 'active') {
        return res.status(403).json({ error: 'This account has been deactivated. Please contact your manager.' });
      }
      const passwordHash = hashPassword(newPassword);
      memberModel.updatePassword(member.id, passwordHash);
      if (!member.clerkUserId) {
        memberModel.setClerkUserId(member.id, clerkUser.userId);
      }
      return res.json({ success: true, message: 'Password synchronized with workplace database.' });
    }

    return res.json({ success: true, message: 'Password reset verified via Clerk.' });
  },

  async memberLookup(req, res) {
    const clerkUser = await getVerifiedClerkUser(req);
    if (!clerkUser || !clerkUser.primaryEmail) {
      return res.status(401).json({ error: 'Verified Clerk session required.' });
    }

    const { email, name } = req.body || {};
    const requestedEmail = email ? String(email).trim().toLowerCase() : '';
    const cleanEmail = requestedEmail && clerkUser.verifiedEmails.includes(requestedEmail)
      ? requestedEmail
      : clerkUser.primaryEmail;

    let member = memberModel.findByClerkUserId(clerkUser.userId) || memberModel.findByEmail(cleanEmail);

    // CASE 1: Member already exists (either previously registered or invited by a manager)
    if (member) {
      if (member.status && member.status !== 'active') {
        return res.status(403).json({
          error: 'This account has been deactivated. Please contact your manager.'
        });
      }

      if (!member.clerkUserId) {
        memberModel.setClerkUserId(member.id, clerkUser.userId);
        member.clerkUserId = clerkUser.userId;
      }

      // Since Clerk authenticated a verified email, mark verified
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

    // CASE 2: New user signing up on their own gets their own isolated workplace & store as manager
    const now = new Date().toISOString();
    const memberId = generateId('mem');
    const workplaceId = generateId('wp');
    const memberName = (String(name || '').trim() || clerkUser.fullName || cleanEmail.split('@')[0]).substring(0, 100);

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
    broadcast('STORE_CREATED', sanitizeStore(defaultStore), workplaceId);

    // Create member as manager in their own workplace
    const newMember = {
      id: memberId,
      workplaceId,
      clerkUserId: clerkUser.userId,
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
    // Strictly delete ONLY the authenticated caller's own account
    const member = req.user;
    if (!member) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    // Safety rule: check managers within the SAME workplace
    const workplaceMembers = memberModel.findByWorkplace(member.workplaceId);
    const workplaceManagers = workplaceMembers.filter((m) => m.role === 'manager' && m.status === 'active');
    if (member.role === 'manager' && workplaceManagers.length <= 1 && workplaceMembers.length > 1) {
      return res.status(400).json({
        error: 'Cannot delete the only manager while other staff members exist in your workplace. Please promote another team member to manager first.'
      });
    }

    // Permanently remove from database
    memberModel.deleteByIdAndWorkplace(member.id, member.workplaceId);

    // Permanently remove from Clerk cloud via Admin API
    await deleteClerkUser(member.clerkUserId, member.email);

    // Broadcast instant session termination to all open tabs of this workplace
    broadcast('MEMBER_DELETED', { id: member.id, email: member.email }, member.workplaceId);
    broadcast('STAFF_REMOVED', { id: member.id, email: member.email }, member.workplaceId);

    return res.json({
      success: true,
      deletedEmail: member.email,
      message: 'Account permanently removed from workplace database'
    });
  },

  async verifyEmail(req, res) {
    const { email, code } = req.body || {};
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanCode = code ? String(code).trim() : '';
    const clientIp = req.ip || 'unknown';
    const otpRateKey = `verify-otp:${clientIp}:${cleanEmail}`;

    const ipLimit = consumeRateLimit(`verify-otp-ip:${clientIp}`, 20, 15 * 60 * 1000);
    if (ipLimit.limited) {
      return res.status(429).json({
        error: `Too many verification attempts. Please wait ${ipLimit.remainingSec} seconds before trying again.`
      });
    }

    const { limited, remainingSec } = checkRateLimit(otpRateKey);
    if (limited) {
      return res.status(429).json({
        error: `Too many failed verification attempts. Please wait ${remainingSec} seconds or request a new code.`
      });
    }

    const member = memberModel.findByEmail(cleanEmail);
    if (!member) {
      recordFailedAttempt(otpRateKey);
      return res.status(400).json({ error: 'Invalid verification code or email.' });
    }

    if (member.status && member.status !== 'active') {
      return res.status(403).json({ error: 'This account has been deactivated. Please contact your manager.' });
    }

    let isVerified = false;

    // 1. Check server-verified Clerk session (never trust an unverified clerkUserId from req.body)
    const clerkUser = await getVerifiedClerkUser(req);
    if (clerkUser && clerkUser.verifiedEmails.includes(cleanEmail)) {
      isVerified = true;
      memberModel.setClerkUserId(member.id, clerkUser.userId);
      member.clerkUserId = clerkUser.userId;
    }

    // 2. Otherwise verify local emailService OTP
    if (!isVerified) {
      if (!cleanCode) {
        return res.status(400).json({ error: 'Verification code is required' });
      }
      const verifyResult = emailService.verifyCode(cleanEmail, cleanCode);
      if (verifyResult.success) {
        isVerified = true;
      }
    }

    if (!isVerified) {
      recordFailedAttempt(otpRateKey);
      const afterLimit = checkRateLimit(otpRateKey);
      if (afterLimit.limited) {
        emailService.clearCode(cleanEmail);
      }
      return res.status(400).json({ error: 'Invalid or expired verification code. Please check your email and try again.' });
    }

    resetFailedAttempts(otpRateKey);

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

    const cleanEmail = String(email).trim().toLowerCase();
    const clientIp = req.ip || 'unknown';

    const ipLimit = consumeRateLimit(`resend-otp-ip:${clientIp}`, 10, 5 * 60 * 1000);
    if (ipLimit.limited) {
      return res.status(429).json({
        error: `Too many verification requests. Please wait ${ipLimit.remainingSec} seconds before trying again.`
      });
    }

    const emailLimit = consumeRateLimit(`resend-otp:${clientIp}:${cleanEmail}`, 3, 5 * 60 * 1000);
    if (emailLimit.limited) {
      return res.status(429).json({
        error: `Please wait ${emailLimit.remainingSec} seconds before requesting another verification code.`
      });
    }

    const member = memberModel.findByEmail(cleanEmail);
    if (member && member.status === 'active' && member.emailVerified === 0) {
      await emailService.sendVerificationCode(member.email, member.name);
    }

    // Uniform response to avoid account/verification enumeration
    res.json({
      success: true,
      message: `If an unverified account exists for ${cleanEmail}, a fresh 6-digit verification code has been sent.`,
      email: cleanEmail
    });
  },

  verifySession(req, res) {
    // Strictly returns session status for the authenticated req.user
    const member = req.user;
    const workplace = workplaceModel.findById(member.workplaceId);
    return res.json({
      active: true,
      member: sanitizeUser(member, workplace ? workplace.name : 'OrderHub')
    });
  }
};

module.exports = authController;
