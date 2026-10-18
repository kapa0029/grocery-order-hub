const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');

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
