import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

const PERSISTENT_AUTH_KEY = 'orderhub_persistent_user';
const STORE_KEY = 'orderhub_active_store_id';
const CLERK_KEY_STORAGE = 'orderhub_clerk_pub_key';

export function AuthProvider({ children }) {
  // Clerk publishable key from env or saved local config
  const envClerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';
  const [clerkPubKey, setClerkPubKey] = useState(() => {
    return localStorage.getItem(CLERK_KEY_STORAGE) || envClerkKey;
  });

  // Persistent User state (remembered forever across app opens like Instagram)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(PERSISTENT_AUTH_KEY);
      return saved ? JSON.parse(saved) : null;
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

  // Fetch stores from backend
  const fetchStores = useCallback(async () => {
    try {
      const res = await fetch('/api/stores');
      if (res.ok) {
        const data = await res.json();
        setStores(data);
        // Default to first store if currentStoreId is invalid
        if (data.length > 0 && !data.some(s => s.id === currentStoreId) && currentStoreId !== 'all') {
          setCurrentStoreId(data[0].id);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch stores:', err);
    }
  }, [currentStoreId, setCurrentStoreId]);

  // Fetch staff directory
  const fetchStaff = useCallback(async () => {
    try {
      const res = await fetch('/api/staff');
      if (res.ok) {
        const data = await res.json();
        setStaffList(data);
      }
    } catch (err) {
      console.warn('Failed to fetch staff:', err);
    }
  }, []);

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

    const userObj = {
      ...data.user,
      token: data.token || 'auth_' + Date.now()
    };

    setCurrentUser(userObj);
    localStorage.setItem(PERSISTENT_AUTH_KEY, JSON.stringify(userObj));

    // Lock staff to their assigned store; managers default to first store or their assigned
    if (userObj.role === 'staff' && userObj.storeId && userObj.storeId !== 'all') {
      setCurrentStoreId(userObj.storeId);
    }

    await Promise.all([fetchStores(), fetchStaff()]);
    return userObj;
  }, [setCurrentStoreId, fetchStores, fetchStaff]);

  // Sync member on Clerk authentication
  const loginWithClerk = useCallback(async (email, displayName = null) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    try {
      const res = await fetch('/api/auth/member-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail })
      });

      let memberData = null;
      if (res.ok) {
        const lookup = await res.json();
        memberData = lookup.member;
      }

      const userObj = {
        email: cleanEmail,
        name: displayName || (memberData ? memberData.name : cleanEmail.split('@')[0]),
        role: memberData ? memberData.role : 'manager', // Default to manager if first user
        storeId: memberData ? memberData.storeId : 'all',
        token: 'clerk_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7)
      };

      setCurrentUser(userObj);
      localStorage.setItem(PERSISTENT_AUTH_KEY, JSON.stringify(userObj));

      if (userObj.role === 'staff' && userObj.storeId && userObj.storeId !== 'all') {
        setCurrentStoreId(userObj.storeId);
      }

      await Promise.all([fetchStores(), fetchStaff()]);
      return userObj;
    } catch (err) {
      console.error('Clerk login sync error:', err);
      const userObj = {
        email: cleanEmail,
        name: displayName || cleanEmail.split('@')[0],
        role: 'manager',
        storeId: 'all',
        token: 'clerk_' + Date.now()
      };
      setCurrentUser(userObj);
      localStorage.setItem(PERSISTENT_AUTH_KEY, JSON.stringify(userObj));
      return userObj;
    }
  }, [setCurrentStoreId, fetchStores, fetchStaff]);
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

    const userObj = {
      ...data.user,
      token: data.token || 'auth_' + Date.now()
    };

    setCurrentUser(userObj);
    localStorage.setItem(PERSISTENT_AUTH_KEY, JSON.stringify(userObj));
    if (params.workplaceName) {
      localStorage.setItem('orderhub_workplace_name', params.workplaceName.trim());
    }

    await Promise.all([fetchStores(), fetchStaff()]);

    if (userObj.storeId && userObj.storeId !== 'all') {
      setCurrentStoreId(userObj.storeId);
    }

    return userObj;
  }, [setCurrentStoreId, fetchStores, fetchStaff]);

  // Delete a store location
  const deleteStore = useCallback(async (storeId) => {
    const res = await fetch(`/api/stores/${storeId}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to delete store');
    }
    await fetchStores();
    if (currentStoreId === storeId) {
      setCurrentStoreId('all');
    }
    return true;
  }, [currentStoreId, setCurrentStoreId, fetchStores]);

  // Clean reset demo fixtures
  const cleanResetSystem = useCallback(async () => {
    const res = await fetch('/api/system/clean-reset', { method: 'POST' });
    if (res.ok) {
      setCurrentUser(null);
      localStorage.removeItem(PERSISTENT_AUTH_KEY);
      await Promise.all([fetchStores(), fetchStaff()]);
      return true;
    }
    throw new Error('Failed to reset system');
  }, [fetchStores, fetchStaff]);

  const clerkSignOutRef = React.useRef(null);
  const registerClerkSignOut = useCallback((fn) => {
    clerkSignOutRef.current = fn;
  }, []);

  const signOut = useCallback(async () => {
    setCurrentUser(null);
    localStorage.removeItem(PERSISTENT_AUTH_KEY);
    if (clerkSignOutRef.current) {
      try {
        await clerkSignOutRef.current();
      } catch (err) {
        console.warn('Clerk signOut error:', err);
      }
    }
  }, []);

  const saveClerkKey = useCallback((key) => {
    const trimmed = (key || '').trim();
    setClerkPubKey(trimmed);
    if (trimmed) {
      localStorage.setItem(CLERK_KEY_STORAGE, trimmed);
    } else {
      localStorage.removeItem(CLERK_KEY_STORAGE);
    }
  }, []);

  // Initialize
  useEffect(() => {
    Promise.all([fetchStores(), fetchStaff()]).finally(() => {
      setIsLoadingAuth(false);
    });
  }, [fetchStores, fetchStaff]);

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
        loginWithEmail,
        loginWithClerk,
        registerManager,
        cleanResetSystem,
        signOut,
        clerkPubKey,
        saveClerkKey,
        registerClerkSignOut,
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
