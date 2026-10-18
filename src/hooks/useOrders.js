import { useState, useEffect, useCallback, useRef } from 'react';
import { playOrderAlertChime } from '../utils/audio';

const CACHE_KEY = 'orderhub_orders_cache';

export function useOrders(onToast, currentStoreId, currentStaffName) {
  const [orders, setOrders] = useState(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  const [syncStatus, setSyncStatus] = useState('connecting');
  const socketRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  const saveCache = (newOrders) => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(newOrders));
    } catch (e) {
      console.warn('Failed to cache orders:', e);
    }
  };

  // Fetch orders from API scoped to active store
  const fetchOrders = useCallback(async (storeId) => {
    try {
      const url = storeId && storeId !== 'all'
        ? `/api/orders?storeId=${encodeURIComponent(storeId)}`
        : '/api/orders';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
        saveCache(data);
      }
    } catch (err) {
      console.warn('Failed to fetch orders:', err);
    }
  }, []);

  // Re-fetch when store changes
  useEffect(() => {
    if (currentStoreId) {
      fetchOrders(currentStoreId);
    }
  }, [currentStoreId, fetchOrders]);

  // Connect WebSocket
  const connectWebSocket = useCallback(() => {
    if (socketRef.current && (socketRef.current.readyState === WebSocket.OPEN || socketRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.port === '5173' ? `${window.location.hostname}:3000` : window.location.host;
    const wsUrl = `${protocol}//${host}`;

    setSyncStatus('connecting');

    try {
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        setSyncStatus('live');
        if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          handleServerMessage(msg);
        } catch (err) {
          console.error('Error parsing WS message:', err);
        }
      };

      socket.onclose = () => {
        setSyncStatus('offline');
        scheduleReconnect();
      };

      socket.onerror = () => {
        setSyncStatus('offline');
      };
    } catch {
      setSyncStatus('offline');
      scheduleReconnect();
    }
  }, []);

  const scheduleReconnect = () => {
    if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    reconnectTimeoutRef.current = setTimeout(() => {
      connectWebSocket();
    }, 3000);
  };

  const handleServerMessage = (msg) => {
    switch (msg.type) {
      case 'INIT_SYNC':
        // If we have a store filter, filter init sync or refetch
        if (currentStoreId && currentStoreId !== 'all') {
          const scoped = (msg.data || []).filter(o => o.storeId === currentStoreId);
          setOrders(scoped);
          saveCache(scoped);
        } else {
          setOrders(msg.data || []);
          saveCache(msg.data || []);
        }
        break;

      case 'ORDER_CREATED':
        // Only include if matches current store or viewing all
        if (!currentStoreId || currentStoreId === 'all' || msg.data.storeId === currentStoreId) {
          setOrders((prev) => {
            if (prev.some((o) => o.id === msg.data.id)) return prev;
            const next = [msg.data, ...prev];
            saveCache(next);
            return next;
          });
          playOrderAlertChime();
          if (onToast) onToast(`Order #${msg.data.shortCode} added!`);
        }
        break;

      case 'ORDER_UPDATED':
        setOrders((prev) => {
          const idx = prev.findIndex((o) => o.id === msg.data.id);
          // If updated order moved out of this store
          if (currentStoreId && currentStoreId !== 'all' && msg.data.storeId !== currentStoreId) {
            const next = prev.filter(o => o.id !== msg.data.id);
            saveCache(next);
            return next;
          }

          if (idx === -1) {
            // Might have been moved into this store
            if (!currentStoreId || currentStoreId === 'all' || msg.data.storeId === currentStoreId) {
              const next = [msg.data, ...prev];
              saveCache(next);
              return next;
            }
            return prev;
          }

          const oldOrder = prev[idx];
          const next = [...prev];
          next[idx] = msg.data;
          saveCache(next);

          if (oldOrder.status !== msg.data.status) {
            if (msg.data.status === 'completed') {
              if (onToast) onToast(`Order #${msg.data.shortCode} completed`);
            } else if (msg.data.status === 'cancelled') {
              if (onToast) onToast(`Order #${msg.data.shortCode} cancelled`);
            }
          }
          return next;
        });
        break;

      case 'ORDER_DELETED':
        setOrders((prev) => {
          const next = prev.filter((o) => o.id !== msg.data.id);
          saveCache(next);
          return next;
        });
        if (onToast) onToast(`Order #${msg.data.shortCode || ''} deleted`);
        break;

      default:
        break;
    }
  };

  useEffect(() => {
    connectWebSocket();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (socketRef.current) socketRef.current.close();
    };
  }, [connectWebSocket]);

  // API Actions
  const createOrder = async (payload) => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        createdBy: currentStaffName || 'Staff'
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to save order');
    }
    const saved = await res.json();
    return saved;
  };

  const updateOrder = async (orderId, updates) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...updates,
        updatedBy: currentStaffName || 'Staff'
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update order');
    }
    return await res.json();
  };

  const deleteOrder = async (orderId) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Failed to delete order');
    return true;
  };

  const handoverOrder = async (orderId) => {
    return await updateOrder(orderId, {
      status: 'completed',
      paymentStatus: 'paid'
    });
  };

  const markSupplierOrdered = async (orderId) => {
    return await updateOrder(orderId, {
      supplierOrderStatus: 'ordered'
    });
  };

  const markSupplierArrived = async (orderId) => {
    return await updateOrder(orderId, {
      supplierOrderStatus: 'arrived',
      status: 'ready_for_pickup'
    });
  };

  const revertSupplierOrder = async (orderId, targetStatus = 'pending') => {
    return await updateOrder(orderId, {
      supplierOrderStatus: targetStatus,
      status: targetStatus === 'arrived' ? 'ready_for_pickup' : 'pending_supplier'
    });
  };

  const cancelOrder = async (orderId) => {
    return await updateOrder(orderId, {
      status: 'cancelled'
    });
  };

  return {
    orders,
    syncStatus,
    fetchOrders,
    createOrder,
    updateOrder,
    deleteOrder,
    handoverOrder,
    markSupplierOrdered,
    markSupplierArrived,
    revertSupplierOrder,
    cancelOrder
  };
}
