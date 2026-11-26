import { useState, useEffect, useCallback, useRef } from 'react';
import { playOrderAlertChime } from '../utils/audio';

const CACHE_KEY = 'orderhub_orders_cache';
const ARCHIVED_CACHE_KEY = 'orderhub_archived_orders_cache';

export function useOrders(onToast, currentStoreId, currentUser) {
  const [orders, setOrders] = useState(() => {
    try {
      if (!currentUser) return [];
      const cached = localStorage.getItem(CACHE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  const [archivedOrders, setArchivedOrders] = useState(() => {
    try {
      if (!currentUser) return [];
      const cached = localStorage.getItem(ARCHIVED_CACHE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  const [syncStatus, setSyncStatus] = useState('connecting');
  const socketRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  const currentStoreIdRef = useRef(currentStoreId);
  currentStoreIdRef.current = currentStoreId;

  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;

  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;

  const saveCache = (newOrders) => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(newOrders));
    } catch (e) {
      console.warn('Failed to cache orders:', e);
    }
  };

  const saveArchivedCache = (newArchived) => {
    try {
      localStorage.setItem(ARCHIVED_CACHE_KEY, JSON.stringify(newArchived));
    } catch (e) {
      console.warn('Failed to cache archived orders:', e);
    }
  };

  // Fetch active orders from API scoped to active store and authenticated workplace
  const fetchOrders = useCallback(async (storeId) => {
    const user = currentUserRef.current;
    if (!user || !user.token) {
      setOrders([]);
      return;
    }

    try {
      const url = storeId && storeId !== 'all'
        ? `/api/orders?storeId=${encodeURIComponent(storeId)}`
        : '/api/orders';
      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'x-user-id': user.id || '',
          'x-user-email': user.email || ''
        }
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
        saveCache(data);
      } else if (res.status === 401) {
        setOrders([]);
        saveCache([]);
      }
    } catch (err) {
      console.warn('Failed to fetch orders:', err);
    }
  }, []);

  // Fetch archived orders from API
  const fetchArchivedOrders = useCallback(async (storeId) => {
    const user = currentUserRef.current;
    if (!user || !user.token) {
      setArchivedOrders([]);
      return;
    }

    try {
      const url = storeId && storeId !== 'all'
        ? `/api/orders/archived?storeId=${encodeURIComponent(storeId)}`
        : '/api/orders/archived';
      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'x-user-id': user.id || '',
          'x-user-email': user.email || ''
        }
      });
      if (res.ok) {
        const data = await res.json();
        setArchivedOrders(data);
        saveArchivedCache(data);
      } else if (res.status === 401) {
        setArchivedOrders([]);
        saveArchivedCache([]);
      }
    } catch (err) {
      console.warn('Failed to fetch archived orders:', err);
    }
  }, []);

  // Re-fetch when store changes or when user changes
  useEffect(() => {
    if (currentUser && currentUser.token) {
      fetchOrders(currentStoreId);
      fetchArchivedOrders(currentStoreId);
    } else {
      setOrders([]);
      setArchivedOrders([]);
    }
  }, [currentStoreId, currentUser?.id, currentUser?.token, fetchOrders, fetchArchivedOrders]);

  const handleServerMessage = useCallback((msg) => {
    const activeStoreId = currentStoreIdRef.current;
    const toastFn = onToastRef.current;

    switch (msg.type) {
      case 'INIT_SYNC':
        if (activeStoreId && activeStoreId !== 'all') {
          const scoped = (msg.data || []).filter((o) => o.storeId === activeStoreId);
          setOrders(scoped);
          saveCache(scoped);
        } else {
          setOrders(msg.data || []);
          saveCache(msg.data || []);
        }
        break;

      case 'ORDER_CREATED':
        if (!activeStoreId || activeStoreId === 'all' || msg.data.storeId === activeStoreId) {
          setOrders((prev) => {
            if (prev.some((o) => o.id === msg.data.id)) return prev;
            const next = [msg.data, ...prev];
            saveCache(next);
            return next;
          });
          playOrderAlertChime();
          if (toastFn) toastFn(`Order #${msg.data.shortCode} added!`);
        }
        break;

      case 'ORDER_UPDATED':
        setOrders((prev) => {
          const idx = prev.findIndex((o) => o.id === msg.data.id);
          if (activeStoreId && activeStoreId !== 'all' && msg.data.storeId !== activeStoreId) {
            const next = prev.filter((o) => o.id !== msg.data.id);
            saveCache(next);
            return next;
          }

          if (idx === -1) {
            if (!activeStoreId || activeStoreId === 'all' || msg.data.storeId === activeStoreId) {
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

          if (oldOrder.status !== msg.data.status && toastFn) {
            if (msg.data.status === 'completed') {
              toastFn(`Order #${msg.data.shortCode} completed`);
            } else if (msg.data.status === 'cancelled') {
              toastFn(`Order #${msg.data.shortCode} cancelled`);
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
        break;

      case 'ORDER_ARCHIVED':
        setOrders((prev) => {
          const next = prev.filter((o) => o.id !== msg.data.id);
          saveCache(next);
          return next;
        });
        setArchivedOrders((prev) => {
          const filtered = prev.filter((o) => o.id !== msg.data.id);
          const next = [msg.data, ...filtered];
          saveArchivedCache(next);
          return next;
        });
        if (toastFn) toastFn(`Order #${msg.data.shortCode || ''} moved to Archived folder (auto-deletes in 30 days)`);
        break;

      case 'ORDER_RESTORED':
        setArchivedOrders((prev) => {
          const next = prev.filter((o) => o.id !== msg.data.id);
          saveArchivedCache(next);
          return next;
        });
        setOrders((prev) => {
          const filtered = prev.filter((o) => o.id !== msg.data.id);
          if (!activeStoreId || activeStoreId === 'all' || msg.data.storeId === activeStoreId) {
            const next = [msg.data, ...filtered];
            saveCache(next);
            return next;
          }
          saveCache(filtered);
          return filtered;
        });
        if (toastFn) toastFn(`Order #${msg.data.shortCode || ''} restored to active orders!`);
        break;

      case 'ORDER_PERMANENTLY_DELETED':
        setArchivedOrders((prev) => {
          const next = prev.filter((o) => o.id !== msg.data.id);
          saveArchivedCache(next);
          return next;
        });
        setOrders((prev) => {
          const next = prev.filter((o) => o.id !== msg.data.id);
          saveCache(next);
          return next;
        });
        if (toastFn) toastFn(`Order permanently deleted`);
        break;

      case 'MEMBER_DELETED':
      case 'STAFF_REMOVED':
        window.dispatchEvent(new CustomEvent('orderhub:member-deleted', { detail: msg.data }));
        break;

      case 'STAFF_ADDED':
      case 'STAFF_UPDATED':
        window.dispatchEvent(new CustomEvent('orderhub:staff-updated', { detail: msg.data }));
        break;

      default:
        break;
    }
  }, []);

  // Connect WebSocket with authentication handshake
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
        const user = currentUserRef.current;
        if (user?.token || user?.id) {
          socket.send(JSON.stringify({
            type: 'AUTH',
            token: user.token,
            userId: user.id,
            workplaceId: user.workplaceId
          }));
        }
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
  }, [handleServerMessage]);

  const scheduleReconnect = () => {
    if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    reconnectTimeoutRef.current = setTimeout(() => {
      connectWebSocket();
    }, 3000);
  };

  useEffect(() => {
    connectWebSocket();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (socketRef.current) socketRef.current.close();
    };
  }, [connectWebSocket]);

  // Re-authenticate socket whenever currentUser changes
  useEffect(() => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      if (currentUser?.token || currentUser?.id) {
        socketRef.current.send(JSON.stringify({
          type: 'AUTH',
          token: currentUser.token,
          userId: currentUser.id,
          workplaceId: currentUser.workplaceId
        }));
      }
    }
  }, [currentUser?.id, currentUser?.token, currentUser?.workplaceId]);

  // API Actions with authenticated headers
  const getAuthHeaders = () => {
    const user = currentUserRef.current;
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${user?.token || ''}`,
      'x-user-id': user?.id || '',
      'x-user-email': user?.email || ''
    };
  };

  const createOrder = async (payload) => {
    const user = currentUserRef.current;
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        ...payload,
        createdBy: user?.name || 'Staff'
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to save order');
    }
    const saved = await res.json();
    setOrders((prev) => {
      if (prev.some((o) => o.id === saved.id)) return prev;
      const activeStore = currentStoreIdRef.current;
      if (!activeStore || activeStore === 'all' || saved.storeId === activeStore) {
        const next = [saved, ...prev];
        saveCache(next);
        return next;
      }
      return prev;
    });
    return saved;
  };

  const updateOrder = async (orderId, updates) => {
    const user = currentUserRef.current;
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        ...updates,
        updatedBy: user?.name || 'Staff'
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update order');
    }
    const updated = await res.json();
    setOrders((prev) => {
      const idx = prev.findIndex((o) => o.id === updated.id);
      if (idx === -1) return prev;
      const next = [...prev];
      next[idx] = updated;
      saveCache(next);
      return next;
    });
    return updated;
  };

  const deleteOrder = async (orderId) => {
    const user = currentUserRef.current;
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        deletedBy: user?.name || user?.email || 'Team Member'
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to delete order');
    }
    const data = await res.json();
    setOrders((prev) => {
      const next = prev.filter((o) => o.id !== orderId);
      saveCache(next);
      return next;
    });
    if (data.order) {
      setArchivedOrders((prev) => {
        const filtered = prev.filter((o) => o.id !== orderId);
        const next = [data.order, ...filtered];
        saveArchivedCache(next);
        return next;
      });
    }
    return data;
  };

  const restoreOrder = async (orderId) => {
    const user = currentUserRef.current;
    const res = await fetch(`/api/orders/${orderId}/restore`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        restoredBy: user?.name || user?.email || 'Team Member'
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to restore order');
    }
    const data = await res.json();
    setArchivedOrders((prev) => {
      const next = prev.filter((o) => o.id !== orderId);
      saveArchivedCache(next);
      return next;
    });
    if (data.order) {
      setOrders((prev) => {
        const filtered = prev.filter((o) => o.id !== orderId);
        const activeStore = currentStoreIdRef.current;
        if (!activeStore || activeStore === 'all' || data.order.storeId === activeStore) {
          const next = [data.order, ...filtered];
          saveCache(next);
          return next;
        }
        return filtered;
      });
    }
    return data.order || data;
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
    // Cancellation is unified with soft-deletion to ensure no data loss
    return await deleteOrder(orderId);
  };

  return {
    orders,
    archivedOrders,
    syncStatus,
    fetchOrders,
    fetchArchivedOrders,
    createOrder,
    updateOrder,
    deleteOrder,
    restoreOrder,
    handoverOrder,
    markSupplierOrdered,
    markSupplierArrived,
    revertSupplierOrder,
    cancelOrder
  };
}
