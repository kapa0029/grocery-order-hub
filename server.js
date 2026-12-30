const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');

['.env.local', '.env'].forEach((file) => {
  const envPath = path.resolve(__dirname, file);
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    try {
      process.loadEnvFile(envPath);
    } catch (_) {}
  }
});

// Normalize Clerk keys if provided as VITE_ prefix
if (!process.env.CLERK_PUBLISHABLE_KEY && process.env.VITE_CLERK_PUBLISHABLE_KEY) {
  process.env.CLERK_PUBLISHABLE_KEY = process.env.VITE_CLERK_PUBLISHABLE_KEY;
}

const { clerkMiddleware } = require('@clerk/express');
const { setupWebSocket } = require('./server/services/websocketService');
const { consumeRateLimit } = require('./server/services/authService');
const orderModel = require('./server/models/orderModel');

// 1. Route imports
const systemRoutes = require('./server/routes/systemRoutes');
const authRoutes = require('./server/routes/authRoutes');
const storeRoutes = require('./server/routes/storeRoutes');
const staffRoutes = require('./server/routes/staffRoutes');
const orderRoutes = require('./server/routes/orderRoutes');
const statsRoutes = require('./server/routes/statsRoutes');

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY === 'true' || process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}

const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// 2. Initialize real-time WebSocket layer
setupWebSocket(server);

// 3. Security & CORS Middlewares
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-XSS-Protection', '0');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

const configuredOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors((req, callback) => {
  const origin = req.headers.origin;
  if (!origin) {
    return callback(null, { origin: true });
  }
  const host = req.headers.host;
  const isSameHost = host && (origin === `http://${host}` || origin === `https://${host}`);
  const isDevOrigin = process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const isConfigured = configuredOrigins.includes(origin);

  if (isSameHost || isDevOrigin || isConfigured) {
    return callback(null, { origin: true, credentials: true });
  }
  return callback(null, { origin: false });
}));

app.use(express.json({ limit: '100kb' }));

// Global API rate limit (per IP) to mitigate automated abuse
app.use('/api', (req, res, next) => {
  const clientIp = req.ip || 'unknown';
  const rate = consumeRateLimit(`api:${clientIp}`, 240, 60 * 1000);
  if (rate.limited) {
    return res.status(429).json({
      error: `Too many requests. Please wait ${rate.remainingSec} seconds and try again.`
    });
  }
  next();
});

const clerkPublishableKey = process.env.CLERK_PUBLISHABLE_KEY || process.env.VITE_CLERK_PUBLISHABLE_KEY;
if (process.env.CLERK_SECRET_KEY && clerkPublishableKey) {
  // Mount clerkMiddleware on /api to verify tokens for API calls while preventing
  // Clerk from attempting HTML document handshake redirects on static or root routes
  app.use('/api', clerkMiddleware({
    publishableKey: clerkPublishableKey,
    secretKey: process.env.CLERK_SECRET_KEY
  }));
} else if (process.env.CLERK_SECRET_KEY && !clerkPublishableKey) {
  console.warn('[backend] Warning: CLERK_SECRET_KEY is present but CLERK_PUBLISHABLE_KEY / VITE_CLERK_PUBLISHABLE_KEY is missing. Clerk middleware skipped.');
}

// Prevent browser/cellular proxy caching
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Static frontend serving
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
} else {
  app.use(express.static(path.join(__dirname, 'public')));
}

// 4. Register API Routes
app.use('/api/system', systemRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/stats', statsRoutes);

// SPA client fallback for non-API routes (deployment ready)
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    const indexPath = path.join(distPath, 'index.html');
    if (fs.existsSync(indexPath)) {
      return res.sendFile(indexPath);
    }
  }
  next();
});

// Error handling middleware
app.use((err, req, res, next) => {
  const status = err.status || 500;
  console.error('[backend] Request error:', err.message);
  const message = status >= 500 && process.env.NODE_ENV === 'production'
    ? 'Internal Server Error'
    : (err.message || 'Internal Server Error');
  res.status(status).json({ error: message });
});

// 5. Background tasks (30-day retention purge)
orderModel.purgeExpired();
const purgeInterval = setInterval(() => {
  orderModel.purgeExpired();
}, 60 * 60 * 1000);

server.on('close', () => {
  clearInterval(purgeInterval);
});

// 6. Start server
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Grocery Order Hub running on http://0.0.0.0:${PORT} (4-Layer Modular Express Architecture)`);
});
