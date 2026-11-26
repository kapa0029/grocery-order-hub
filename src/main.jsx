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
    handleClerkSessionTerminated,
    registerClerkDeleteUser,
    currentUser
  } = useAuthContext();

  const handleClerkUserLoaded = useCallback((email, name) => {
    loginWithClerk(email, name);
  }, [loginWithClerk]);

  return (
    <ClerkWrapper
      publishableKey={clerkPubKey}
      currentUser={currentUser}
      onClerkUserLoaded={handleClerkUserLoaded}
      onRegisterSignOut={registerClerkSignOut}
      onClerkSessionTerminated={handleClerkSessionTerminated}
      onRegisterDeleteAccount={registerClerkDeleteUser}
    >
      {children}
    </ClerkWrapper>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
