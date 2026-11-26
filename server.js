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
const orderModel = require('./server/models/orderModel');

// 1. Route imports
const systemRoutes = require('./server/routes/systemRoutes');
const authRoutes = require('./server/routes/authRoutes');
const storeRoutes = require('./server/routes/storeRoutes');
const staffRoutes = require('./server/routes/staffRoutes');
const orderRoutes = require('./server/routes/orderRoutes');
const statsRoutes = require('./server/routes/statsRoutes');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// 2. Initialize real-time WebSocket layer
setupWebSocket(server);

// 3. Middlewares
app.use(cors());
app.use(express.json());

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
  console.error('[backend] Request error:', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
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
