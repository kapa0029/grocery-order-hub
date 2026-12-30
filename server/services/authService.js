const crypto = require('node:crypto');

// Use configured signing secret; never fall back to a hardcoded source-code string.
// In development without env keys, generate an ephemeral per-process CSPRNG secret.
const AUTH_SECRET = (() => {
  const configured = process.env.AUTH_SECRET || process.env.CLERK_SECRET_KEY;
  if (configured && configured.trim().length >= 16) {
    return configured.trim();
  }
  const ephemeral = crypto.randomBytes(32).toString('hex');
  if (process.env.NODE_ENV === 'production') {
    console.warn('[security] WARNING: AUTH_SECRET is not set in production. Generated an ephemeral signing key; sessions will reset on restart.');
  } else {
    console.warn('[security] AUTH_SECRET not set; using an ephemeral per-process session key.');
  }
  return ephemeral;
})();

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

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

// Cryptographically signed session tokens (HMAC-SHA256) with explicit expiration
function createSessionToken(payload, ttlMs = SESSION_TTL_MS) {
  const now = Date.now();
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({
    ...payload,
    iat: now,
    exp: now + ttlMs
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
    const parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
    if (!parsedHeader || parsedHeader.alg !== 'HS256' || parsedHeader.typ !== 'JWT') {
      return null;
    }

    const expectedSig = crypto.createHmac('sha256', AUTH_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');

    const sigBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSig);
    if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || typeof payload !== 'object') {
      return null;
    }
    if (typeof payload.exp !== 'number' || Date.now() > payload.exp) {
      return null;
    }
    return payload;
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
const slidingWindows = new Map();
const MAX_RATE_LIMIT_ENTRIES = 10000;

function pruneMapIfNeeded(map, isExpiredFn) {
  if (map.size <= MAX_RATE_LIMIT_ENTRIES) return;
  for (const [k, v] of map.entries()) {
    if (isExpiredFn(v)) {
      map.delete(k);
    }
  }
  if (map.size > MAX_RATE_LIMIT_ENTRIES) {
    map.clear();
  }
}

function checkRateLimit(key, maxAttempts = 5, lockDurationMs = 15 * 60 * 1000) {
  const now = Date.now();
  const record = failedAttempts.get(key);
  if (record && record.lockedUntil > now) {
    const remainingSec = Math.ceil((record.lockedUntil - now) / 1000);
    return { limited: true, remainingSec };
  }
  if (record && record.lockedUntil > 0 && record.lockedUntil <= now) {
    failedAttempts.delete(key);
  }
  return { limited: false };
}

function recordFailedAttempt(key, maxAttempts = 5, lockDurationMs = 15 * 60 * 1000) {
  const now = Date.now();
  pruneMapIfNeeded(failedAttempts, (r) => r.lockedUntil > 0 && r.lockedUntil <= now);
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

function consumeRateLimit(key, maxRequests = 20, windowMs = 60 * 1000) {
  const now = Date.now();
  pruneMapIfNeeded(slidingWindows, (r) => r.resetAt <= now);
  let record = slidingWindows.get(key);
  if (!record || record.resetAt <= now) {
    record = { count: 0, resetAt: now + windowMs };
  }
  record.count += 1;
  slidingWindows.set(key, record);
  if (record.count > maxRequests) {
    return { limited: true, remainingSec: Math.max(1, Math.ceil((record.resetAt - now) / 1000)) };
  }
  return { limited: false };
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
  consumeRateLimit,
  sanitizeUser,
  sanitizeMember,
  sanitizeStore,
  parseStoreIds,
  userHasStoreAccess,
  formatStoreIds
};
