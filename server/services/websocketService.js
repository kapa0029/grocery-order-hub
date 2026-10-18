const { WebSocketServer, WebSocket } = require('ws');
const orderModel = require('../models/orderModel');

let wss = null;

function setupWebSocket(server) {
  wss = new WebSocketServer({ server });

  wss.on('connection', (ws) => {
    const allOrders = orderModel.findAll();
    ws.send(JSON.stringify({ type: 'INIT_SYNC', data: allOrders, timestamp: Date.now() }));

    ws.isAlive = true;
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (message) => {
      try {
        const parsed = JSON.parse(message);
        if (parsed.type === 'PING') {
          ws.send(JSON.stringify({ type: 'PONG' }));
        }
      } catch (e) {}
    });
  });

  const pingInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) return ws.terminate();
      ws.isAlive = false;
      ws.ping();
    });
  }, 25000);

  wss.on('close', () => {
    clearInterval(pingInterval);
  });

  return wss;
}

function broadcast(eventType, payload) {
  if (!wss) return;
  const msg = JSON.stringify({ type: eventType, data: payload, timestamp: Date.now() });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

module.exports = {
  setupWebSocket,
  broadcast
};
