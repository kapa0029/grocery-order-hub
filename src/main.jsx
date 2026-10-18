import React from 'react';
import ReactDOM from 'react-dom/client';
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
  const { clerkPubKey, loginWithClerk, registerClerkSignOut } = useAuthContext();

  const handleClerkUserLoaded = (email, name) => {
    loginWithClerk(email, name);
  };

  return (
    <ClerkWrapper
      publishableKey={clerkPubKey}
      onClerkUserLoaded={handleClerkUserLoaded}
      onRegisterSignOut={registerClerkSignOut}
    >
      {children}
    </ClerkWrapper>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
