import React, { useEffect } from 'react';
import { ClerkProvider, useUser, useClerk } from '@clerk/clerk-react';

export function ClerkWrapper({ publishableKey, children, onClerkUserLoaded, onRegisterSignOut }) {
  if (!publishableKey || !publishableKey.startsWith('pk_')) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <ClerkSync onUserLoaded={onClerkUserLoaded} onRegisterSignOut={onRegisterSignOut}>
        {children}
      </ClerkSync>
    </ClerkProvider>
  );
}

function ClerkSync({ children, onUserLoaded, onRegisterSignOut }) {
  const { isLoaded, isSignedIn, user } = useUser();
  const clerk = useClerk();

  useEffect(() => {
    if (onRegisterSignOut && clerk) {
      onRegisterSignOut(() => clerk.signOut());
    }
  }, [onRegisterSignOut, clerk]);

  useEffect(() => {
    if (isLoaded && isSignedIn && user && onUserLoaded) {
      const email = user.primaryEmailAddress?.emailAddress;
      const name = user.fullName || user.firstName || email?.split('@')[0];
      if (email) {
        onUserLoaded(email, name);
      }
    }
  }, [isLoaded, isSignedIn, user, onUserLoaded]);

  return <>{children}</>;
}
