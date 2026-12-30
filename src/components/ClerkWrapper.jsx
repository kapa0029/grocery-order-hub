import { useEffect, useRef } from 'react';
import { ClerkProvider, useUser, useClerk } from '@clerk/clerk-react';

export function ClerkWrapper({
  publishableKey,
  children,
  currentUser,
  onClerkUserLoaded,
  onRegisterSignOut,
  onRegisterGetToken,
  onClerkSessionTerminated,
  onRegisterDeleteAccount
}) {
  if (!publishableKey || !publishableKey.startsWith('pk_')) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <ClerkSync
        currentUser={currentUser}
        onUserLoaded={onClerkUserLoaded}
        onRegisterSignOut={onRegisterSignOut}
        onRegisterGetToken={onRegisterGetToken}
        onSessionTerminated={onClerkSessionTerminated}
        onRegisterDeleteAccount={onRegisterDeleteAccount}
      >
        {children}
      </ClerkSync>
    </ClerkProvider>
  );
}

function ClerkSync({ children, currentUser, onUserLoaded, onRegisterSignOut, onRegisterGetToken, onSessionTerminated, onRegisterDeleteAccount }) {
  const { isLoaded, isSignedIn, user } = useUser();
  const clerk = useClerk();
  const lastSyncedUserRef = useRef(null);
  const wasSignedInRef = useRef(false);

  // Register token getter with Clerk
  useEffect(() => {
    if (onRegisterGetToken && clerk) {
      onRegisterGetToken(async () => {
        try {
          return clerk.session ? await clerk.session.getToken() : null;
        } catch {
          return null;
        }
      });
    }
  }, [onRegisterGetToken, clerk]);

  // Register sign-out trigger with Clerk
  useEffect(() => {
    if (onRegisterSignOut && clerk) {
      onRegisterSignOut(async () => {
        lastSyncedUserRef.current = null;
        wasSignedInRef.current = false;
        try {
          await clerk.signOut();
        } catch (err) {
          console.warn('Clerk signOut error:', err);
        }
      });
    }
  }, [onRegisterSignOut, clerk]);

  // Register account deletion trigger with Clerk
  useEffect(() => {
    if (onRegisterDeleteAccount) {
      onRegisterDeleteAccount(async () => {
        if (user && typeof user.delete === 'function') {
          await user.delete();
        }
      });
    }
  }, [onRegisterDeleteAccount, user]);

  useEffect(() => {
    if (!isLoaded) return;

    // Prevent auto-sync if user explicitly signed out
    if (localStorage.getItem('orderhub_explicit_signout') === 'true') {
      return;
    }

    if (isSignedIn && user) {
      wasSignedInRef.current = true;
      const email = user.primaryEmailAddress?.emailAddress;
      const name = user.fullName || user.firstName || email?.split('@')[0];
      const syncKey = `${user.id}:${email}`;

      // Sync if new user OR if currentUser in AuthContext is null/missing
      if (email && (!currentUser || lastSyncedUserRef.current?.syncKey !== syncKey)) {
        lastSyncedUserRef.current = { syncKey, email, id: user.id };
        if (onUserLoaded) {
          Promise.resolve(clerk?.session?.getToken?.())
            .catch(() => null)
            .then((clerkToken) => {
              onUserLoaded(email, name, clerkToken || null);
            });
        }
      }
    } else {
      // User is not signed in
      // If they were previously signed in, their session terminated (either deleted account or signed out)
      if (wasSignedInRef.current || lastSyncedUserRef.current) {
        const terminatedEmail = lastSyncedUserRef.current?.email;
        wasSignedInRef.current = false;
        lastSyncedUserRef.current = null;
        if (onSessionTerminated) {
          onSessionTerminated(terminatedEmail);
        }
      }
    }
  }, [isLoaded, isSignedIn, user, currentUser, onUserLoaded, onSessionTerminated]);

  return <>{children}</>;
}
