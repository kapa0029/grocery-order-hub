const { getAuth } = require('@clerk/express');
const memberModel = require('../models/memberModel');
const { verifySessionToken } = require('../services/authService');

function getSafeClerkAuth(req) {
  try {
    const auth = getAuth(req);
    return auth && auth.userId ? auth : null;
  } catch {
    return null;
  }
}

function authenticateUser(req, res, next) {
  let token = null;
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  } else if (req.headers['x-auth-token']) {
    token = String(req.headers['x-auth-token']).trim();
  }

  let member = null;

  // 1. Verify cryptographically signed HMAC session token
  if (token) {
    const decoded = verifySessionToken(token);
    if (decoded && decoded.userId) {
      member = memberModel.findById(decoded.userId);
    }
  }

  // 2. Verified Clerk session from @clerk/express
  if (!member) {
    const clerkAuth = getSafeClerkAuth(req);
    if (clerkAuth && clerkAuth.userId) {
      member = memberModel.findByClerkUserId(clerkAuth.userId);
    }
  }

  if (!member || member.status !== 'active' || member.emailVerified === 0) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  req.user = member;
  next();
}

function requireManager(req, res, next) {
  if (!req.user || req.user.role !== 'manager') {
    return res.status(403).json({ error: 'Access denied: Manager permissions required.' });
  }
  next();
}

module.exports = {
  getSafeClerkAuth,
  authenticateUser,
  requireManager
};

