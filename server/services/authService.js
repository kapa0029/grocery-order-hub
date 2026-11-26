const crypto = require('node:crypto');

const AUTH_SECRET = process.env.AUTH_SECRET || process.env.CLERK_SECRET_KEY || 'orderhub_secret_hmac_key_2026';

function hashPassword(password) {
  if (!password) return '';
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

// Pre-computed hash to equalize response timing when an email does not exist
const DUMMY_HASH = hashPassword('timing_safe_dummy_password_hash_placeholder');

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  try {
    const [salt, key] = storedHash.split(':');
    const keyBuffer = Buffer.from(key, 'hex');
    const derivedKey = crypto.scryptSync(password, salt, 64);
    if (keyBuffer.length !== derivedKey.length) {
      return false;
    }
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  } catch {
    return false;
  }
}

// Cryptographically signed session tokens (HMAC-SHA256)
function createSessionToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({
    ...payload,
    iat: Date.now()
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', AUTH_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  try {
    const expectedSig = crypto.createHmac('sha256', AUTH_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');

    const sigBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSig);
    if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
      return null;
    }
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

// Cryptographically secure random tokens using CSPRNG
function generateToken(prefix = 'auth') {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(24).toString('hex')}`;
}

// Cryptographically secure unique IDs
function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
}

// In-memory rate limiter for failed authentication attempts (5 attempts, 15m lock)
const failedAttempts = new Map();

function checkRateLimit(key, maxAttempts = 5, lockDurationMs = 15 * 60 * 1000) {
  const now = Date.now();
  const record = failedAttempts.get(key);
  if (record && record.lockedUntil > now) {
    const remainingSec = Math.ceil((record.lockedUntil - now) / 1000);
    return { limited: true, remainingSec };
  }
  return { limited: false };
}

function recordFailedAttempt(key, maxAttempts = 5, lockDurationMs = 15 * 60 * 1000) {
  const now = Date.now();
  const record = failedAttempts.get(key) || { count: 0, lockedUntil: 0 };
  record.count += 1;
  if (record.count >= maxAttempts) {
    record.lockedUntil = now + lockDurationMs;
    record.count = 0;
  }
  failedAttempts.set(key, record);
}

function resetFailedAttempts(key) {
  failedAttempts.delete(key);
}

// Client-safe sanitizers to prevent exposing sensitive internal data (passwords, tokens, internal IDs)
function sanitizeUser(m, workplaceName = '') {
  if (!m) return null;
  return {
    id: m.id,
    email: m.email,
    name: m.name,
    role: m.role,
    storeId: m.storeId,
    workplaceId: m.workplaceId,
    workplaceName: workplaceName || 'OrderHub'
  };
}

function sanitizeMember(m) {
  if (!m) return null;
  return {
    id: m.id,
    email: m.email,
    name: m.name,
    role: m.role,
    storeId: m.storeId,
    status: m.status || 'active',
    emailVerified: m.emailVerified ? 1 : 0
  };
}

function sanitizeStore(s) {
  if (!s) return null;
  return {
    id: s.id,
    name: s.name,
    locationCode: s.locationCode,
    address: s.address || '',
    phone: s.phone || ''
  };
}

// Store access helper utilities for multi-location RBAC
function parseStoreIds(storeIdInput) {
  if (!storeIdInput) return ['all'];
  if (Array.isArray(storeIdInput)) {
    if (storeIdInput.includes('all')) return ['all'];
    const unique = [...new Set(storeIdInput.map(s => String(s).trim()).filter(Boolean))];
    return unique.length === 0 ? ['all'] : unique;
  }
  const str = String(storeIdInput).trim();
  if (str === 'all' || !str) return ['all'];
  const parts = str.split(',').map(s => s.trim()).filter(Boolean);
  if (parts.includes('all') || parts.length === 0) return ['all'];
  return [...new Set(parts)];
}

function userHasStoreAccess(user, targetStoreId) {
  if (!user || !targetStoreId) return false;
  const storeIds = parseStoreIds(user.storeId);
  if (storeIds.includes('all')) return true;
  if (targetStoreId === 'all') return false;
  return storeIds.includes(targetStoreId);
}

function formatStoreIds(storeIdInput) {
  const parsed = parseStoreIds(storeIdInput);
  if (parsed.includes('all')) return 'all';
  if (parsed.length === 1) return parsed[0];
  return parsed.sort().join(',');
}

module.exports = {
  DUMMY_HASH,
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  generateToken,
  generateId,
  checkRateLimit,
  recordFailedAttempt,
  resetFailedAttempts,
  sanitizeUser,
  sanitizeMember,
  sanitizeStore,
  parseStoreIds,
  userHasStoreAccess,
  formatStoreIds
};
