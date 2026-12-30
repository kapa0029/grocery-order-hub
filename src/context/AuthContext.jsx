import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { parseStoreIds } from '../utils/formatters';

const AuthContext = createContext(null);

const PERSISTENT_AUTH_KEY = 'orderhub_persistent_user';
const STORE_KEY = 'orderhub_active_store_id';
const CLERK_KEY_STORAGE = 'orderhub_clerk_pub_key';
const EXPLICIT_SIGNOUT_KEY = 'orderhub_explicit_signout';

// Clear sensitive client-side order & state caches
const clearClientCaches = () => {
  try {
    localStorage.removeItem('orderhub_orders_cache');
    localStorage.removeItem('orderhub_archived_orders_cache');
  } catch (_) {}
};

// Ensure only essential non-sensitive fields reach and remain in client-side state
const sanitizeClientUser = (u) => {
  if (!u) return null;
  return {
    id: u.id || '',
    email: u.email || '',
    name: u.name || '',
    role: u.role || 'staff',
    storeId: u.storeId || 'all',
    workplaceId: u.workplaceId || '',
    workplaceName: u.workplaceName || '',
    token: u.token || ''
  };
};

export function AuthProvider({ children }) {
  // Clerk publishable key from env or saved local config (strictly publishable key)
  const envClerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';
  const [clerkPubKey, setClerkPubKey] = useState(() => {
    return localStorage.getItem(CLERK_KEY_STORAGE) || envClerkKey;
  });

  // Persistent User state (remembered across app opens)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      if (localStorage.getItem(EXPLICIT_SIGNOUT_KEY) === 'true') {
        return null;
      }
      const saved = localStorage.getItem(PERSISTENT_AUTH_KEY);
      return saved ? sanitizeClientUser(JSON.parse(saved)) : null;
    } catch {
      return null;
    }
  });

  // Stores & Active Store Selection
  const [stores, setStores] = useState([]);
  const [currentStoreId, setCurrentStoreIdState] = useState(() => {
    return localStorage.getItem(STORE_KEY) || 'store_1';
  });
  const [staffList, setStaffList] = useState([]);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  // Save active store selection
  const setCurrentStoreId = useCallback((storeId) => {
    setCurrentStoreIdState(storeId);
    localStorage.setItem(STORE_KEY, storeId);
  }, []);

  // Fetch stores from backend scoped to the authenticated user's workplace
  const fetchStores = useCallback(async (userOverride = null) => {
    const user = userOverride || currentUser;
    if (!user || !user.token) {
      setStores([]);
      return [];
    }

    try {
      const res = await fetch('/api/stores', {
        headers: {
          'Authorization': `Bearer ${user.token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setStores(data);
        // Default to 'all' or first store if currentStoreId is invalid or not in user's stores
        setCurrentStoreIdState((prevId) => {
          const userStoreIds = parseStoreIds(user?.storeId);
          const hasGlobal = userStoreIds.includes('all');
          if (!hasGlobal) {
            // User is scoped to specific store(s)
            if (!prevId || prevId === 'all' || !data.some((s) => s.id === prevId)) {
              const nextId = data[0]?.id || '';
              if (nextId) localStorage.setItem(STORE_KEY, nextId);
              return nextId;
            }
            return prevId;
          }
          if (data.length > 0 && !data.some((s) => s.id === prevId) && prevId !== 'all') {
            const nextId = 'all';
            localStorage.setItem(STORE_KEY, nextId);
            return nextId;
          }
          return prevId;
        });
        return data;
      } else if (res.status === 401) {
        setStores([]);
      }
    } catch (err) {
      console.warn('Failed to fetch stores:', err);
    }
    return [];
  }, [currentUser]);

  // Fetch staff directory: strictly restricted to managers (staff never fetches or holds personnel records)
  const fetchStaff = useCallback(async (userOverride = null) => {
    const user = userOverride || currentUser;
    if (!user || !user.token || user.role !== 'manager') {
      setStaffList([]);
      return [];
    }

    try {
      const res = await fetch('/api/staff', {
        headers: {
          'Authorization': `Bearer ${user.token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setStaffList(data);
        return data;
      } else {
        setStaffList([]);
      }
    } catch (err) {
      console.warn('Failed to fetch staff:', err);
    }
    return [];
  }, [currentUser]);

  // Update a team member's access level & permissions
  const updateStaffMember = useCallback(async (id, updates) => {
    if (!currentUser?.token) throw new Error('Not authenticated');
    const res = await fetch(`/api/staff/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${currentUser.token}`
      },
      body: JSON.stringify(updates)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update team member access');
    }
    await fetchStaff();
    return data;
  }, [currentUser, fetchStaff]);

  // Session recency tracker to prevent verification race conditions
  const lastLoginTimeRef = React.useRef(Date.now());

  // Sync member profile with backend on email & password login
  const loginWithEmail = useCallback(async (email, password) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password: password || '' })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Login failed. Please check your credentials.');
    }

    // If new team member account requires email verification before sign-in
    if (data.requiresVerification) {
      return data;
    }

    // Wipe any cross-session order caches from prior logins
    clearClientCaches();

    const userObj = sanitizeClientUser({
      ...data.user,
      token: data.token
    });

    localStorage.removeItem(EXPLICIT_SIGNOUT_KEY);
    lastLoginTimeRef.current = Date.now();
    setCurrentUser(userObj);
    localStorage.setItem(PERSISTENT_AUTH_KEY, JSON.stringify(userObj));
    if (userObj.workplaceName) {
      localStorage.setItem('orderhub_workplace_name', userObj.workplaceName);
    }

    // Lock user to their assigned store(s); users with global 'all' access can switch stores
    const userStoreIds = parseStoreIds(userObj.storeId);
    if (!userStoreIds.includes('all')) {
      setCurrentStoreId(userStoreIds[0]);
    } else {
      setCurrentStoreIdState((prev) => {
        const target = prev || 'all';
        localStorage.setItem(STORE_KEY, target);
        return target;
      });
    }

    const promises = [fetchStores(userObj)];
    if (userObj.role === 'manager') {
      promises.push(fetchStaff(userObj));
    }
    await Promise.all(promises);
    return userObj;
  }, [setCurrentStoreId, fetchStores, fetchStaff]);

  const clerkGetTokenRef = React.useRef(null);
  const registerClerkGetToken = useCallback((fn) => {
    clerkGetTokenRef.current = fn;
  }, []);

  // Sync member on Clerk authentication
  const loginWithClerk = useCallback(async (email, displayName = null, explicitToken = null) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    try {
      const clerkToken = explicitToken || (clerkGetTokenRef.current ? await clerkGetTokenRef.current() : null);
      const headers = { 'Content-Type': 'application/json' };
      if (clerkToken) {
        headers['Authorization'] = `Bearer ${clerkToken}`;
      }

      const res = await fetch('/api/auth/member-lookup', {
        method: 'POST',
        headers,
        body: JSON.stringify({ email: cleanEmail, name: displayName })
      });

      const lookup = await res.json().catch(() => ({}));
      if (!res.ok || !lookup.member || !lookup.token) {
        throw new Error(lookup.error || 'Clerk authentication verification failed');
      }

      const memberData = lookup.member;
      const token = lookup.token;

      // Wipe any cross-session order caches from prior logins
      clearClientCaches();

      const userObj = sanitizeClientUser({
        id: memberData.id,
        email: memberData.email || cleanEmail,
        name: memberData.name || displayName || cleanEmail.split('@')[0],
        role: memberData.role,
        storeId: memberData.storeId || 'all',
        workplaceId: memberData.workplaceId || '',
        workplaceName: memberData.workplaceName || '',
        token
      });

      localStorage.removeItem(EXPLICIT_SIGNOUT_KEY);
      lastLoginTimeRef.current = Date.now();
      setCurrentUser(userObj);
      localStorage.setItem(PERSISTENT_AUTH_KEY, JSON.stringify(userObj));
      if (userObj.workplaceName) {
        localStorage.setItem('orderhub_workplace_name', userObj.workplaceName);
      }

      const clerkStoreIds = parseStoreIds(userObj.storeId);
      if (!clerkStoreIds.includes('all')) {
        setCurrentStoreId(clerkStoreIds[0]);
      } else {
        setCurrentStoreIdState((prev) => {
          const target = prev || 'all';
          localStorage.setItem(STORE_KEY, target);
          return target;
        });
      }

      const promises = [fetchStores(userObj)];
      if (userObj.role === 'manager') {
        promises.push(fetchStaff(userObj));
      }
      await Promise.all(promises);
      return userObj;
    } catch (err) {
      console.error('Clerk login sync error:', err);
      throw err;
    }
  }, [setCurrentStoreId, fetchStores, fetchStaff]);

  // Complete email verification for team members onboarded by managers
  const verifyEmailCode = useCallback(async (email, code, explicitClerkToken = null) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const clerkToken = explicitClerkToken || (clerkGetTokenRef.current ? await clerkGetTokenRef.current() : null);
    const headers = { 'Content-Type': 'application/json' };
    if (clerkToken) {
      headers['Authorization'] = `Bearer ${clerkToken}`;
    }

    const res = await fetch('/api/auth/verify-email', {
      method: 'POST',
      headers,
      body: JSON.stringify({ email: cleanEmail, code: String(code).trim() })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Verification failed. Please check your code.');
    }

    clearClientCaches();

    const userObj = sanitizeClientUser({
      ...data.user,
      token: data.token
    });

    localStorage.removeItem(EXPLICIT_SIGNOUT_KEY);
    lastLoginTimeRef.current = Date.now();
    setCurrentUser(userObj);
    localStorage.setItem(PERSISTENT_AUTH_KEY, JSON.stringify(userObj));
    if (userObj.workplaceName) {
      localStorage.setItem('orderhub_workplace_name', userObj.workplaceName);
    }

    const verifyStoreIds = parseStoreIds(userObj.storeId);
    if (!verifyStoreIds.includes('all')) {
      setCurrentStoreId(verifyStoreIds[0]);
    } else {
      setCurrentStoreIdState((prev) => {
        const target = prev || 'all';
        localStorage.setItem(STORE_KEY, target);
        return target;
      });
    }

    const promises = [fetchStores(userObj)];
    if (userObj.role === 'manager') {
      promises.push(fetchStaff(userObj));
    }
    await Promise.all(promises);
    return userObj;
  }, [setCurrentStoreId, fetchStores, fetchStaff]);

  // Resend 6-digit verification code to unverified team member
  const resendVerificationCode = useCallback(async (email) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const res = await fetch('/api/auth/resend-email-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to resend verification code');
    }
    return data;
  }, []);

  const registerManager = useCallback(async (params) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Registration failed.');
    }

    clearClientCaches();

    const userObj = sanitizeClientUser({
      ...data.user,
      token: data.token
    });

    localStorage.removeItem(EXPLICIT_SIGNOUT_KEY);
    setCurrentUser(userObj);
    localStorage.setItem(PERSISTENT_AUTH_KEY, JSON.stringify(userObj));
    if (userObj.workplaceName) {
      localStorage.setItem('orderhub_workplace_name', userObj.workplaceName);
    }

    await Promise.all([fetchStores(userObj), fetchStaff(userObj)]);

    if (userObj.storeId && userObj.storeId !== 'all') {
      setCurrentStoreId(userObj.storeId);
    }

    return userObj;
  }, [setCurrentStoreId, fetchStores, fetchStaff]);

  // Delete a store location within authenticated user's workplace
  const deleteStore = useCallback(async (storeId) => {
    if (!currentUser?.token) throw new Error('Authentication required');
    const res = await fetch(`/api/stores/${storeId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${currentUser.token}`
      }
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to delete store');
    }
    await fetchStores(currentUser);
    setCurrentStoreIdState((prevId) => {
      if (prevId === storeId) {
        localStorage.setItem(STORE_KEY, 'all');
        return 'all';
      }
      return prevId;
    });
    return true;
  }, [currentUser, fetchStores]);

  const clerkSignOutRef = React.useRef(null);
  const registerClerkSignOut = useCallback((fn) => {
    clerkSignOutRef.current = fn;
  }, []);

  const clerkDeleteUserRef = React.useRef(null);
  const registerClerkDeleteUser = useCallback((fn) => {
    clerkDeleteUserRef.current = fn;
  }, []);

  const signOut = useCallback(async () => {
    clearClientCaches();
    localStorage.setItem(EXPLICIT_SIGNOUT_KEY, 'true');
    localStorage.removeItem(PERSISTENT_AUTH_KEY);
    localStorage.removeItem(STORE_KEY);
    localStorage.removeItem('orderhub_workplace_name');
    setCurrentUser(null);
    setStores([]);
    setStaffList([]);

    if (clerkSignOutRef.current) {
      try {
        await clerkSignOutRef.current();
      } catch (err) {
        console.warn('Clerk signOut error:', err);
      }
    }
  }, []);

  // Permanently delete user account from local SQLite database and Clerk (if active)
  const deleteAccount = useCallback(async () => {
    if (!currentUser?.token) {
      throw new Error('Authentication required to delete account');
    }

    try {
      // Delete from backend first so manager-protection rules are enforced before removing Clerk user
      const res = await fetch('/api/auth/account', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser.token}`
        }
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to delete account');
      }

      if (clerkDeleteUserRef.current) {
        try {
          await clerkDeleteUserRef.current();
        } catch (err) {
          console.warn('Clerk cloud delete note:', err);
        }
      }
    } catch (err) {
      console.warn('Local account delete note:', err);
      throw err;
    } finally {
      clearClientCaches();
      localStorage.setItem(EXPLICIT_SIGNOUT_KEY, 'true');
      setCurrentUser(null);
      setStores([]);
      setStaffList([]);
      localStorage.removeItem(PERSISTENT_AUTH_KEY);
      localStorage.removeItem(STORE_KEY);
      localStorage.removeItem('orderhub_workplace_name');

      if (clerkSignOutRef.current) {
        try {
          await clerkSignOutRef.current();
        } catch (_) {}
      }
    }
  }, [currentUser]);

  // Handle external Clerk session termination
  const handleClerkSessionTerminated = useCallback(async () => {
    clearClientCaches();
    localStorage.setItem(EXPLICIT_SIGNOUT_KEY, 'true');
    setCurrentUser(null);
    setStores([]);
    setStaffList([]);
    localStorage.removeItem(PERSISTENT_AUTH_KEY);
    localStorage.removeItem(STORE_KEY);
    localStorage.removeItem('orderhub_workplace_name');
  }, []);

  // Real-time listener for WebSocket deletion broadcasts
  useEffect(() => {
    const handleMemberDeleted = (e) => {
      const data = e.detail;
      const targetEmail = data?.email?.toLowerCase();
      const targetId = data?.id;
      const currentEmail = currentUser?.email?.toLowerCase();

      // 1. If this active session belongs to the deleted account, sign them out immediately
      if (currentEmail && (currentEmail === targetEmail || currentUser?.id === targetId)) {
        clearClientCaches();
        setCurrentUser(null);
        setStores([]);
        setStaffList([]);
        localStorage.removeItem(PERSISTENT_AUTH_KEY);
        localStorage.removeItem(STORE_KEY);
        localStorage.removeItem('orderhub_workplace_name');
        return;
      }

      // 2. If a team member in this workplace deleted their account on their own,
      // immediately remove them from the manager's staff directory state in real-time
      if (targetId || targetEmail) {
        setStaffList((prev) => prev.filter((m) => {
          if (targetId && m.id === targetId) return false;
          if (targetEmail && m.email?.toLowerCase() === targetEmail) return false;
          return true;
        }));
      }

      // 3. Re-sync with backend DB to guarantee absolute consistency with database
      if (currentUser && currentUser.token && currentUser.role === 'manager') {
        fetchStaff(currentUser);
      }
    };

    window.addEventListener('orderhub:member-deleted', handleMemberDeleted);
    return () => {
      window.removeEventListener('orderhub:member-deleted', handleMemberDeleted);
    };
  }, [currentUser, fetchStaff]);

  // Real-time listener for WebSocket staff member updates (e.g. email verified status)
  useEffect(() => {
    const handleStaffUpdated = (e) => {
      const updated = e.detail;
      if (!updated?.id) return;
      setStaffList((prev) => {
        const index = prev.findIndex((m) => m.id === updated.id);
        if (index >= 0) {
          const next = [...prev];
          next[index] = { ...next[index], ...updated };
          return next;
        }
        return [updated, ...prev];
      });

      // If the updated staff member is currentUser, update their live session role and storeId
      if (currentUser && updated.id === currentUser.id) {
        setCurrentUser((prev) => (prev ? { ...prev, role: updated.role, storeId: updated.storeId } : prev));
      }

      // Re-sync with database to ensure full data consistency (managers only)
      if (currentUser && currentUser.token && currentUser.role === 'manager') {
        fetchStaff(currentUser);
      }
    };

    window.addEventListener('orderhub:staff-updated', handleStaffUpdated);
    return () => {
      window.removeEventListener('orderhub:staff-updated', handleStaffUpdated);
    };
  }, [currentUser, fetchStaff]);

  // Active session verification on mount & focus (detects deleted accounts across tabs)
  const verifyCurrentSession = useCallback(async () => {
    if (!currentUser?.email) return;

    if (Date.now() - lastLoginTimeRef.current < 6000) return;

    try {
      const res = await fetch('/api/auth/verify-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser.token || ''}`
        }
      });
      if (res.status === 401) {
        clearClientCaches();
        setCurrentUser(null);
        setStores([]);
        setStaffList([]);
        localStorage.removeItem(PERSISTENT_AUTH_KEY);
        localStorage.removeItem(STORE_KEY);
        localStorage.removeItem('orderhub_workplace_name');
      }
    } catch (_) {}
  }, [currentUser]);

  // Only verify on window tab focus and on initial mount
  useEffect(() => {
    const timer = setTimeout(() => {
      verifyCurrentSession();
    }, 1500);
    window.addEventListener('focus', verifyCurrentSession);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', verifyCurrentSession);
    };
  }, [verifyCurrentSession]);

  const saveClerkKey = useCallback((key) => {
    const trimmed = (key || '').trim();
    setClerkPubKey(trimmed);
    if (trimmed) {
      localStorage.setItem(CLERK_KEY_STORAGE, trimmed);
    } else {
      localStorage.removeItem(CLERK_KEY_STORAGE);
    }
  }, []);

  // Initialize on mount: fetch stores for all users; fetch staff strictly for managers
  useEffect(() => {
    if (currentUser && currentUser.token) {
      const promises = [fetchStores(currentUser)];
      if (currentUser.role === 'manager') {
        promises.push(fetchStaff(currentUser));
      }
      Promise.all(promises).finally(() => {
        setIsLoadingAuth(false);
      });
    } else {
      setIsLoadingAuth(false);
    }
  }, [currentUser?.id, currentUser?.role]);

  const isManager = currentUser?.role === 'manager';
  const role = currentUser?.role || 'staff';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role,
        isManager,
        currentStoreId,
        setCurrentStoreId,
        stores,
        fetchStores,
        deleteStore,
        staffList,
        fetchStaff,
        updateStaffMember,
        loginWithEmail,
        verifyEmailCode,
        resendVerificationCode,
        loginWithClerk,
        registerManager,
        signOut,
        deleteAccount,
        handleClerkSessionTerminated,
        clerkPubKey,
        saveClerkKey,
        registerClerkSignOut,
        registerClerkGetToken,
        registerClerkDeleteUser,
        isLoadingAuth
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
