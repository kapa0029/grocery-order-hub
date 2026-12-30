const { WebSocketServer, WebSocket } = require('ws');
const orderModel = require('../models/orderModel');
const memberModel = require('../models/memberModel');
const { verifySessionToken, userHasStoreAccess, parseStoreIds } = require('./authService');

let wss = null;

function setupWebSocket(server) {
  wss = new WebSocketServer({ server });

  wss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.workplaceId = null;
    ws.userId = null;

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (message) => {
      try {
        const parsed = JSON.parse(message);
        if (parsed.type === 'PING') {
          ws.send(JSON.stringify({ type: 'PONG' }));
        } else if (parsed.type === 'AUTH') {
          let verifiedMember = null;
          if (parsed.token) {
            const decoded = verifySessionToken(parsed.token);
            if (decoded && decoded.userId) {
              const member = memberModel.findById(decoded.userId);
              if (
                member &&
                member.status === 'active' &&
                member.emailVerified !== 0 &&
                member.workplaceId === decoded.workplaceId
              ) {
                verifiedMember = member;
              }
            }
          }

          if (verifiedMember) {
            ws.workplaceId = verifiedMember.workplaceId;
            ws.userId = verifiedMember.id;
            ws.role = verifiedMember.role;
            ws.storeId = verifiedMember.storeId;

            // Scope initial sync so staff/manager ONLY receives orders for their accessible stores
            const userStoreIds = parseStoreIds(verifiedMember.storeId);
            let workplaceOrders = [];
            if (userStoreIds.includes('all')) {
              workplaceOrders = orderModel.findByWorkplace(verifiedMember.workplaceId);
            } else {
              workplaceOrders = orderModel.findByWorkplace(verifiedMember.workplaceId)
                .filter((o) => userStoreIds.includes(o.storeId));
            }

            ws.send(JSON.stringify({
              type: 'INIT_SYNC',
              data: workplaceOrders,
              timestamp: Date.now()
            }));
          }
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

function broadcast(eventType, payload, targetWorkplaceId = null) {
  if (!wss || !targetWorkplaceId) return;
  const msg = JSON.stringify({ type: eventType, data: payload, timestamp: Date.now() });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      if (!client.workplaceId || client.workplaceId !== targetWorkplaceId) {
        return;
      }

      // If client is restricted to specific stores, never broadcast other stores' orders to them
      if (eventType.startsWith('ORDER_') && payload && payload.storeId) {
        if (!userHasStoreAccess(client, payload.storeId)) {
          return;
        }
      }

      // Keep server-side socket RBAC state synchronized when a member is updated
      if (eventType === 'STAFF_UPDATED' && payload && client.userId === payload.id) {
        if (payload.status && payload.status !== 'active') {
          client.send(msg);
          client.close(4003, 'Account deactivated');
          return;
        }
        if (payload.role) client.role = payload.role;
        if (payload.storeId !== undefined) client.storeId = payload.storeId;
      }

      // If event is STAFF_ADDED or STAFF_UPDATED, only send to managers or the affected user
      if (eventType === 'STAFF_ADDED' || eventType === 'STAFF_UPDATED') {
        if (client.role !== 'manager' && client.userId !== payload?.id) {
          return;
        }
      }

      client.send(msg);

      if ((eventType === 'MEMBER_DELETED' || eventType === 'STAFF_REMOVED') && payload && client.userId === payload.id) {
        client.close(4001, 'Account removed');
      }
    }
  });
}

module.exports = {
  setupWebSocket,
  broadcast
};
