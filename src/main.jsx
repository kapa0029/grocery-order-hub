import { StrictMode, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AuthProvider, useAuthContext } from './context/AuthContext';
import { ClerkWrapper } from './components/ClerkWrapper';
import './index.css';

function Root() {
  return (
    <AuthProvider>
      <ClerkBridge>
        <App />
      </ClerkBridge>
    </AuthProvider>
  );
}

function ClerkBridge({ children }) {
  const {
    clerkPubKey,
    loginWithClerk,
    registerClerkSignOut,
    registerClerkGetToken,
    handleClerkSessionTerminated,
    registerClerkDeleteUser,
    currentUser
  } = useAuthContext();

  const handleClerkUserLoaded = useCallback((email, name, clerkToken) => {
    loginWithClerk(email, name, clerkToken).catch(() => {});
  }, [loginWithClerk]);

  return (
    <ClerkWrapper
      publishableKey={clerkPubKey}
      currentUser={currentUser}
      onClerkUserLoaded={handleClerkUserLoaded}
      onRegisterSignOut={registerClerkSignOut}
      onRegisterGetToken={registerClerkGetToken}
      onClerkSessionTerminated={handleClerkSessionTerminated}
      onRegisterDeleteAccount={registerClerkDeleteUser}
    >
      {children}
    </ClerkWrapper>
  );
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
