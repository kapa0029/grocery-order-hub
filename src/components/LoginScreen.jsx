import { useState, useEffect, useRef } from 'react';
import {
  ShoppingBag,
  ArrowRight,
  Store,
  CheckCircle2,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  Sparkles,
  RefreshCw,
  X,
  XCircle,
  Mail,
  ShieldCheck,
  Check
} from 'lucide-react';
import { useSignIn, useSignUp, useUser, useClerk } from '@clerk/clerk-react';
import { useAuthContext } from '../context/AuthContext';
import { ClerkForgotPassword } from './ClerkForgotPassword';

export function LoginScreen({ onLoginSuccess }) {
  const {
    loginWithEmail,
    verifyEmailCode,
    resendVerificationCode,
    loginWithClerk,
    registerManager,
    stores
  } = useAuthContext();

  // Clerk Authentication hooks
  const { isLoaded: isSignInLoaded, signIn, setActive: setSignInActive } = useSignIn();
  const { isLoaded: isSignUpLoaded, signUp, setActive: setSignUpActive } = useSignUp();
  const { isLoaded: isUserLoaded, isSignedIn, user: clerkUser } = useUser();
  const clerk = useClerk();

  const [activeTab, setActiveTab] = useState('signin'); // 'signin' | 'register'

  // Sign In State
  const [signInStep, setSignInStep] = useState('form'); // 'form' | 'second_factor' | 'email_verification'
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [secondFactorCode, setSecondFactorCode] = useState('');
  const [secondFactorStrategy, setSecondFactorStrategy] = useState('email_code');
  const [secondFactorTarget, setSecondFactorTarget] = useState('');

  // Team Member Email Verification State
  const [verificationEmail, setVerificationEmail] = useState('');
  const [verificationName, setVerificationName] = useState('');
  const [verificationCodeInput, setVerificationCodeInput] = useState('');
  const [clerkVerificationMode, setClerkVerificationMode] = useState(false);

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Register State
  const [regStep, setRegStep] = useState('form'); // 'form' | 'verify'
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regWorkplaceName, setRegWorkplaceName] = useState('');
  const [regStoreName, setRegStoreName] = useState('');
  const [regStoreCode, setRegStoreCode] = useState('');
  const [regStoreAddress, setRegStoreAddress] = useState('');
  const [regStorePhone, setRegStorePhone] = useState('');
  const [regVerificationCode, setRegVerificationCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Status & Feedback Messages
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  // Countdown timer for registration resend code
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Check system status on mount
  useEffect(() => {
    fetch('/api/system/status')
      .then((res) => res.json())
      .then((data) => {
        if (data && (data.initialized === false || (data.storeCount === 0 && data.memberCount === 0))) {
          setActiveTab('register');
        }
      })
      .catch(() => {});
  }, [stores.length]);

  // Helper to dispatch Clerk's 6-digit email verification code to user's real email
  const triggerClerkVerification = async (email, password) => {
    if (!isSignUpLoaded || !signUp) return;
    try {
      await signUp.create({
        emailAddress: email,
        password: password
      });
      await signUp.prepareEmailAddressVerification({
        strategy: 'email_code'
      });
      setClerkVerificationMode(true);
    } catch (clerkSignUpErr) {
      console.warn('Clerk signUp dispatch notice:', clerkSignUpErr);
      if (signUp?.status === 'missing_requirements') {
        try {
          await signUp.prepareEmailAddressVerification({
            strategy: 'email_code'
          });
          setClerkVerificationMode(true);
        } catch (prepErr) {
          console.warn('Clerk prepare retry notice:', prepErr);
        }
      }
    }
  };

  // --- SIGN IN HANDLER ---
  const handleSignInSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current || isSubmitting) return;
    if (!signInEmail.trim() || !signInPassword) {
      setErrorMsg('Please enter both email and password');
      return;
    }

    localStorage.removeItem('orderhub_explicit_signout');
    isSubmittingRef.current = true;
    localStorage.removeItem('orderhub_explicit_signout');
    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (isSignInLoaded && signIn) {
        const res = await signIn.create({
          identifier: signInEmail.trim(),
          password: signInPassword
        });

        if (res.status === 'complete') {
          if (setSignInActive && res.createdSessionId) {
            await setSignInActive({ session: res.createdSessionId });
          }
          const clerkToken = clerk?.session ? await clerk.session.getToken().catch(() => null) : null;
          const user = await loginWithClerk(signInEmail.trim(), res.identifier, clerkToken);
          if (onLoginSuccess) onLoginSuccess(user);
          return;
        } else if (res.status === 'needs_second_factor') {
          const factors = res.supportedSecondFactors || [];
          const emailFactor = factors.find((f) => f.strategy === 'email_code');
          const phoneFactor = factors.find((f) => f.strategy === 'phone_code');
          const totpFactor = factors.find((f) => f.strategy === 'totp');

          let strategy = 'email_code';
          let target = signInEmail.trim();

          if (emailFactor) {
            strategy = 'email_code';
            target = emailFactor.safeIdentifier || signInEmail.trim();
            await signIn.prepareSecondFactor({ strategy: 'email_code' });
          } else if (phoneFactor) {
            strategy = 'phone_code';
            target = phoneFactor.safeIdentifier || 'your phone';
            await signIn.prepareSecondFactor({ strategy: 'phone_code' });
          } else if (totpFactor) {
            strategy = 'totp';
            target = 'your Authenticator App';
          } else if (factors.length > 0) {
            strategy = factors[0].strategy;
            target = factors[0].safeIdentifier || 'your device';
            if (strategy === 'email_code' || strategy === 'phone_code') {
              await signIn.prepareSecondFactor({ strategy });
            }
          }

          setSecondFactorStrategy(strategy);
          setSecondFactorTarget(target);
          setSignInStep('second_factor');
          setResendCooldown(30);
          setSuccessMsg(`A 6-digit second-factor code was sent to ${target}.`);
          return;
        } else {
          throw new Error(`Sign-in requires additional verification: ${res.status}`);
        }
      } else {
        // Fallback to local email/password login
        const loginRes = await loginWithEmail(signInEmail.trim(), signInPassword);
        if (loginRes?.requiresVerification) {
          const emailToVerify = loginRes.email || signInEmail.trim();
          setVerificationEmail(emailToVerify);
          setVerificationName(loginRes.name || '');

          // Dispatch verification code via Clerk directly to user's email
          await triggerClerkVerification(emailToVerify, signInPassword);

          setSignInStep('email_verification');
          setResendCooldown(45);
          setSuccessMsg(`A 6-digit verification code has been sent to ${emailToVerify} via email.`);
          return;
        }
        if (onLoginSuccess) onLoginSuccess(loginRes);
      }
    } catch (clerkErr) {
      // 1. Detect if Clerk returned "session_exists" ("You're already signed in.")
      const isSessionExists =
        clerkErr?.errors?.[0]?.code === 'session_exists' ||
        clerkErr?.message?.toLowerCase().includes('already signed in') ||
        clerkErr?.errors?.[0]?.message?.toLowerCase().includes('already signed in');

      if (isSessionExists) {
        const activeEmail = (
          clerkUser?.primaryEmailAddress?.emailAddress ||
          clerk?.session?.user?.primaryEmailAddress?.emailAddress ||
          signInEmail.trim()
        ).toLowerCase();

        // If signing in with the same email or no other email given, complete sign-in immediately
        if (!signInEmail.trim() || activeEmail === signInEmail.trim().toLowerCase()) {
          try {
            const clerkToken = clerk?.session ? await clerk.session.getToken().catch(() => null) : null;
            const user = await loginWithClerk(
              activeEmail,
              clerkUser?.fullName || clerk?.session?.user?.fullName,
              clerkToken
            );
            if (onLoginSuccess) onLoginSuccess(user);
            return;
          } catch (syncErr) {
            console.warn('Sync existing session error:', syncErr);
          }
        } else {
          // Explicitly switching to a different email: sign out from prior Clerk session and sign into the new one
          try {
            if (clerk && typeof clerk.signOut === 'function') {
              await clerk.signOut();
            }
            const res = await signIn.create({
              identifier: signInEmail.trim(),
              password: signInPassword
            });
            if (res.status === 'complete') {
              if (setSignInActive && res.createdSessionId) {
                await setSignInActive({ session: res.createdSessionId });
              }
              const clerkToken = clerk?.session ? await clerk.session.getToken().catch(() => null) : null;
              const user = await loginWithClerk(signInEmail.trim(), res.identifier, clerkToken);
              if (onLoginSuccess) onLoginSuccess(user);
              return;
            }
          } catch (switchErr) {
            console.warn('Switch session retry error:', switchErr);
          }
        }
      }

      // 2. Check if user was registered locally or offline before Clerk was connected
      try {
        const loginRes = await loginWithEmail(signInEmail.trim(), signInPassword);
        if (loginRes?.requiresVerification) {
          const emailToVerify = loginRes.email || signInEmail.trim();
          setVerificationEmail(emailToVerify);
          setVerificationName(loginRes.name || '');

          // Dispatch verification code via Clerk directly to user's email
          await triggerClerkVerification(emailToVerify, signInPassword);

          setSignInStep('email_verification');
          setResendCooldown(45);
          setSuccessMsg(`A 6-digit verification code has been sent to ${emailToVerify} via email.`);
          return;
        }
        if (onLoginSuccess) onLoginSuccess(loginRes);
        return;
      } catch (localErr) {
        // Prioritize the error message returned from our server (e.g. "Incorrect password. Please try again.")
        const msg =
          localErr.message ||
          clerkErr?.errors?.[0]?.longMessage ||
          clerkErr?.errors?.[0]?.message ||
          clerkErr?.message ||
          'Invalid email or password';
        setErrorMsg(msg);
      }
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  // --- SIGN IN: SECOND FACTOR HANDLERS ---
  const handleVerifySecondFactor = async (e) => {
    e.preventDefault();
    if (!secondFactorCode.trim()) {
      setErrorMsg('Please enter the 6-digit verification code');
      return;
    }

    localStorage.removeItem('orderhub_explicit_signout');
    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (isSignInLoaded && signIn) {
        const completeSignIn = await signIn.attemptSecondFactor({
          strategy: secondFactorStrategy,
          code: secondFactorCode.trim()
        });

        if (completeSignIn.status === 'complete') {
          if (setSignInActive && completeSignIn.createdSessionId) {
            await setSignInActive({ session: completeSignIn.createdSessionId });
          }
          const clerkToken = clerk?.session ? await clerk.session.getToken().catch(() => null) : null;
          const user = await loginWithClerk(signInEmail.trim(), completeSignIn.identifier, clerkToken);
          if (onLoginSuccess) onLoginSuccess(user);
          return;
        } else {
          throw new Error(`Verification status: ${completeSignIn.status}`);
        }
      }
    } catch (err) {
      console.error('Second factor verification error:', err);
      const msg =
        err.errors?.[0]?.longMessage ||
        err.errors?.[0]?.message ||
        err.message ||
        'Invalid or expired verification code';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendSecondFactor = async () => {
    if (resendCooldown > 0 || !isSignInLoaded || !signIn) return;
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      if (secondFactorStrategy === 'email_code' || secondFactorStrategy === 'phone_code') {
        await signIn.prepareSecondFactor({ strategy: secondFactorStrategy });
        setResendCooldown(45);
        setSuccessMsg(`A new verification code has been sent to ${secondFactorTarget}.`);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to resend code');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelSecondFactor = () => {
    setSignInStep('form');
    setSecondFactorCode('');
    setErrorMsg('');
    setSuccessMsg('');
  };

  // --- TEAM MEMBER EMAIL VERIFICATION HANDLERS ---
  const handleVerifyTeamMemberEmail = async (e) => {
    e.preventDefault();
    const code = verificationCodeInput.trim();
    if (!code) {
      setErrorMsg('Please enter the 6-digit verification code sent to your email');
      return;
    }

    localStorage.removeItem('orderhub_explicit_signout');
    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    let clerkToken = null;

    try {
      // 1. If Clerk verification was active, verify the code with Clerk first
      if (clerkVerificationMode && isSignUpLoaded && signUp) {
        try {
          const completeSignUp = await signUp.attemptEmailAddressVerification({
            code
          });
          if (completeSignUp.status === 'complete') {
            if (setSignUpActive && completeSignUp.createdSessionId) {
              await setSignUpActive({ session: completeSignUp.createdSessionId });
            }
            clerkToken = clerk?.session ? await clerk.session.getToken().catch(() => null) : null;
          }
        } catch (clerkVerifyErr) {
          console.warn('Clerk email verification notice:', clerkVerifyErr);
          const msg =
            clerkVerifyErr?.errors?.[0]?.longMessage ||
            clerkVerifyErr?.errors?.[0]?.message ||
            clerkVerifyErr?.message;
          if (msg && !msg.toLowerCase().includes('already')) {
            throw new Error(msg);
          }
        }
      }

      // 2. Complete verification with our backend database
      const user = await verifyEmailCode(verificationEmail, code, clerkToken);
      setSuccessMsg('Email successfully verified! Welcome to OrderHub.');
      if (onLoginSuccess) onLoginSuccess(user);
    } catch (err) {
      console.error('Email verification error:', err);
      setErrorMsg(err.message || 'Invalid or expired verification code');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendTeamMemberCode = async () => {
    if (resendCooldown > 0 || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      // Request Clerk to resend code if in Clerk verification mode
      if (clerkVerificationMode && isSignUpLoaded && signUp) {
        await signUp.prepareEmailAddressVerification({
          strategy: 'email_code'
        });
      }
      await resendVerificationCode(verificationEmail);
      setResendCooldown(45);
      setSuccessMsg(`A fresh 6-digit verification code has been sent to ${verificationEmail}.`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to resend code');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelTeamVerification = () => {
    setSignInStep('form');
    setVerificationCodeInput('');
    setClerkVerificationMode(false);
    setErrorMsg('');
    setSuccessMsg('');
  };

  // --- REGISTER: STEP 1 (SUBMIT FORM & SEND CODE) ---
  const handleInitiateRegister = async (e) => {
    e.preventDefault();
    if (!regEmail.trim() || !regPassword || !regName.trim()) {
      setErrorMsg('Please provide Name, Email, and Password');
      return;
    }
    if (regPassword.length < 15) {
      setErrorMsg('Password must be at least 15 characters long for security');
      return;
    }

    localStorage.removeItem('orderhub_explicit_signout');
    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (isSignUpLoaded && signUp) {
        const trimmedEmail = regEmail.trim();

        await signUp.create({
          emailAddress: trimmedEmail,
          password: regPassword
        });

        // Send 6-digit email code
        await signUp.prepareEmailAddressVerification({
          strategy: 'email_code'
        });

        setRegStep('verify');
        setResendCooldown(30);
        setSuccessMsg(`We sent a 6-digit verification code to ${trimmedEmail}!`);
      } else {
        // Fallback without Clerk
        const user = await registerManager({
          name: regName.trim(),
          email: regEmail.trim(),
          password: regPassword,
          workplaceName: regWorkplaceName.trim(),
          initialStoreName: regStoreName.trim(),
          initialStoreCode: regStoreCode.trim().toUpperCase(),
          initialStoreAddress: regStoreAddress.trim(),
          initialStorePhone: regStorePhone.trim()
        });
        if (onLoginSuccess) onLoginSuccess(user);
      }
    } catch (err) {
      console.error('Sign-up error:', err);
      const msg =
        err.errors?.[0]?.longMessage ||
        err.errors?.[0]?.message ||
        err.message ||
        'Registration could not be completed';
      setErrorMsg(msg);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  // --- REGISTER: RESEND CODE ---
  const handleResendRegisterCode = async () => {
    if (resendCooldown > 0 || !isSignUpLoaded || !signUp) return;
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await signUp.prepareEmailAddressVerification({
        strategy: 'email_code'
      });
      setResendCooldown(45);
      setSuccessMsg('A new verification code has been sent to your email.');
    } catch (err) {
      const msg =
        err.errors?.[0]?.longMessage ||
        err.errors?.[0]?.message ||
        err.message ||
        'Failed to resend code';
      setErrorMsg(msg);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  // --- REGISTER: STEP 2 (VERIFY CODE & COMPLETE) ---
  const handleVerifyRegisterCode = async (e) => {
    e.preventDefault();
    if (!regVerificationCode.trim()) {
      setErrorMsg('Please enter the 6-digit verification code from your email');
      return;
    }

    localStorage.removeItem('orderhub_explicit_signout');
    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (isSignUpLoaded && signUp) {
        const completeSignUp = await signUp.attemptEmailAddressVerification({
          code: regVerificationCode.trim()
        });

        if (completeSignUp.status === 'complete') {
          // Store workplace & manager account in local database
          const user = await registerManager({
            name: regName.trim(),
            email: regEmail.trim(),
            password: regPassword,
            workplaceName: regWorkplaceName.trim(),
            initialStoreName: regStoreName.trim(),
            initialStoreCode: regStoreCode.trim().toUpperCase(),
            initialStoreAddress: regStoreAddress.trim(),
            initialStorePhone: regStorePhone.trim()
          });

          if (setSignUpActive && completeSignUp.createdSessionId) {
            await setSignUpActive({ session: completeSignUp.createdSessionId });
          }

          if (onLoginSuccess) onLoginSuccess(user);
        } else {
          throw new Error(`Verification status: ${completeSignUp.status}`);
        }
      }
    } catch (err) {
      console.error('Verification error:', err);
      const msg =
        err.errors?.[0]?.longMessage ||
        err.errors?.[0]?.message ||
        err.message ||
        'Invalid or expired verification code';
      setErrorMsg(msg);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleForgotSuccess = async (email, name) => {
    setShowForgotModal(false);
    setSuccessMsg('Password updated successfully! Welcome back.');
    try {
      const clerkToken = clerk?.session ? await clerk.session.getToken().catch(() => null) : null;
      const user = await loginWithClerk(email, name, clerkToken);
      if (onLoginSuccess) onLoginSuccess(user);
    } catch (err) {
      console.warn('Post-reset login sync notice:', err);
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-[var(--canvas)] flex flex-col justify-between p-3 xs:p-4 sm:p-6 text-[var(--ink)]">
      {/* Top Banner / Brand */}
      <div className="w-full max-w-md mx-auto pt-2.5 sm:pt-6 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[var(--primary)] text-[var(--on-primary)] mb-2.5 sm:mb-3 relative">
          <ShoppingBag size={24} className="text-[var(--on-primary)] sm:w-[26px] sm:h-[26px]" />
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[var(--accent)] ring-2 ring-[var(--canvas)]" />
        </div>
        <h1 className="text-2xl xs:text-3xl sm:text-[38px] font-medium tracking-[-0.02em] leading-none text-[var(--ink)]">
          OrderHub
        </h1>
        <p className="text-xs sm:text-sm font-medium text-[var(--ink-muted)] mt-1.5 sm:mt-2">
          Universal Workplace <span className="text-[var(--accent)]">Pre-Order &amp; Pickup</span> Management
        </p>
      </div>

      {/* Main Card */}
      <div className="w-full max-w-md mx-auto my-auto bg-[var(--canvas-soft)] rounded-[var(--r-xxl)] p-4 xs:p-5 sm:p-8 border border-[var(--hairline)] mt-4 mb-4">
        {/* Navigation Tabs (Sign In vs Create Account) */}
        <div className="flex items-center p-1 bg-[var(--surface-muted)] rounded-full mb-4 sm:mb-5 border border-[var(--hairline)]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('signin');
              setSignInStep('form');
              setRegStep('form');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`cursor-pointer flex-1 py-2.5 text-xs font-medium rounded-full transition-all flex items-center justify-center gap-1.5 min-h-[44px] ${
              activeTab === 'signin'
                ? 'bg-[var(--canvas)] text-[var(--ink)] shadow-xs'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <LogIn size={14} />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('register');
              setSignInStep('form');
              setRegStep('form');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`cursor-pointer flex-1 py-2.5 text-xs font-medium rounded-full transition-all flex items-center justify-center gap-1.5 min-h-[44px] ${
              activeTab === 'register'
                ? 'bg-[var(--canvas)] text-[var(--ink)] shadow-xs'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <UserPlus size={14} />
            <span>Create Account</span>
          </button>
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-[var(--semantic-danger-bg)] border border-[var(--semantic-danger)]/30 text-[var(--semantic-danger-ink)] text-xs font-medium">
            {errorMsg}
          </div>
        )}

        {/* Success Notification */}
        {successMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
            {successMsg}
          </div>
        )}

        {/* TAB 1: SIGN IN - 2FA STEP */}
        {activeTab === 'signin' && signInStep === 'second_factor' && (
          <form onSubmit={handleVerifySecondFactor} className="space-y-4">
            <div className="bg-[var(--semantic-success-bg)] p-3 rounded-2xl border border-[var(--semantic-success)]/30 text-xs text-[var(--semantic-success)] flex items-center justify-between">
              <div className="flex items-center gap-2 truncate">
                <ShieldCheck size={16} className="shrink-0 text-[var(--accent)]" />
                <span className="truncate">Two-Factor Security Verification</span>
              </div>
              <button
                type="button"
                onClick={handleCancelSecondFactor}
                className="cursor-pointer text-[11px] font-bold text-[var(--accent)] hover:underline shrink-0 ml-2"
              >
                Back
              </button>
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-[var(--ink)]">
                Enter 6-Digit Verification Code
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                {secondFactorStrategy === 'totp'
                  ? 'Enter the 6-digit code from your Authenticator app.'
                  : `We sent a 6-digit verification code to ${secondFactorTarget}.`}
              </p>
            </div>

            <div>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={secondFactorCode}
                onChange={(e) => setSecondFactorCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                required
                className="w-full text-center text-xl tracking-widest font-mono font-bold py-3 px-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent)] min-h-[48px]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || secondFactorCode.length < 6}
              className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm tracking-wide shadow-md shadow-[var(--shadow-float)] transition-all duration-150 active:scale-[0.97] min-h-[48px] flex items-center justify-center gap-2"
            >
              <span>{isSubmitting ? 'Verifying...' : 'Verify & Sign In'}</span>
              <ArrowRight size={16} />
            </button>

            {secondFactorStrategy !== 'totp' && (
              <div className="flex items-center justify-between text-xs pt-1 px-1">
                <button
                  type="button"
                  onClick={handleResendSecondFactor}
                  disabled={resendCooldown > 0 || isSubmitting}
                  className={`cursor-pointer inline-flex items-center gap-1 font-bold min-h-[36px] ${
                    resendCooldown > 0 ? 'text-[var(--ink-muted)] cursor-not-allowed' : 'text-[var(--accent)] hover:underline'
                  }`}
                >
                  <RefreshCw size={12} className={resendCooldown > 0 ? 'animate-spin' : ''} />
                  <span>{resendCooldown > 0 ? `Resend code (${resendCooldown}s)` : 'Resend code'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCancelSecondFactor}
                  className="cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink)] min-h-[36px] flex items-center"
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        )}

        {/* TAB 1: SIGN IN - TEAM MEMBER EMAIL VERIFICATION STEP */}
        {activeTab === 'signin' && signInStep === 'email_verification' && (
          <form onSubmit={handleVerifyTeamMemberEmail} className="space-y-4">
            <div className="bg-[var(--semantic-success-bg)] p-3 rounded-2xl border border-[var(--semantic-success)]/30 text-xs text-[var(--semantic-success)] flex items-center justify-between">
              <div className="flex items-center gap-2 truncate">
                <ShieldCheck size={16} className="shrink-0 text-[var(--accent)]" />
                <span className="truncate font-bold">Team Member Email Verification</span>
              </div>
              <button
                type="button"
                onClick={handleCancelTeamVerification}
                className="cursor-pointer text-[11px] font-bold text-[var(--accent)] hover:underline shrink-0 ml-2 min-h-[36px] flex items-center"
              >
                Back to Sign In
              </button>
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-[var(--ink)]">
                Verify Your Work Email
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Your manager generated your team account. Please enter the 6-digit verification code sent to <strong className="text-[var(--ink)]">{verificationEmail}</strong>.
              </p>
            </div>

            <div>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={verificationCodeInput}
                onChange={(e) => setVerificationCodeInput(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                required
                className="w-full text-center text-xl tracking-widest font-mono font-bold py-3 px-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent)] min-h-[48px] text-[16px] sm:text-xl"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || verificationCodeInput.length < 6}
              className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm tracking-wide shadow-md shadow-[var(--shadow-float)] transition-all duration-150 active:scale-[0.97] min-h-[48px] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  <span>Verifying Email...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>Verify Email &amp; Sign In</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-xs pt-1 px-1">
              <button
                type="button"
                onClick={handleResendTeamMemberCode}
                disabled={resendCooldown > 0 || isSubmitting}
                className={`cursor-pointer inline-flex items-center gap-1 font-bold min-h-[44px] ${
                  resendCooldown > 0 ? 'text-[var(--ink-muted)] cursor-not-allowed' : 'text-[var(--accent)] hover:underline'
                }`}
              >
                <RefreshCw size={12} className={resendCooldown > 0 ? 'animate-spin' : ''} />
                <span>{resendCooldown > 0 ? `Resend code (${resendCooldown}s)` : 'Resend code'}</span>
              </button>
              <button
                type="button"
                onClick={handleCancelTeamVerification}
                className="cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink)] min-h-[44px] flex items-center"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* TAB 1: SIGN IN - FORM STEP */}
        {activeTab === 'signin' && signInStep === 'form' && (
          <form onSubmit={handleSignInSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                Work / Login Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  placeholder="name@workplace.com"
                  required
                  className="w-full px-4 py-2.5 pl-10 rounded-[var(--r-md)] bg-[var(--canvas)] border border-[var(--input-border)] text-[var(--ink)] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent)] transition-all min-h-[44px]"
                />
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] pointer-events-none" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-[var(--ink-muted)]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="cursor-pointer text-[11px] font-medium text-[var(--ink)] underline decoration-[var(--accent)] underline-offset-4 min-h-[36px] flex items-center"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showSignInPassword ? 'text' : 'password'}
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-4 py-2.5 pr-12 rounded-[var(--r-md)] bg-[var(--canvas)] border border-[var(--input-border)] text-[var(--ink)] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent)] transition-all min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => setShowSignInPassword(!showSignInPassword)}
                  className="cursor-pointer absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] hover:text-[var(--ink)] p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-[var(--surface-muted)] transition-colors"
                  aria-label={showSignInPassword ? 'Hide password' : 'Show password'}
                >
                  {showSignInPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-medium text-sm tracking-wide transition-all duration-150 active:scale-[0.97] min-h-[48px] flex items-center justify-center gap-2 mt-2"
            >
              <span>{isSubmitting ? 'Signing In...' : 'Sign In to Workplace'}</span>
              <ArrowRight size={16} />
            </button>

            <div className="text-center pt-2">
              <span className="text-xs text-[var(--ink-muted)]">
                Don't have an account yet?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('register');
                    setRegStep('form');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="cursor-pointer font-medium text-[var(--ink)] underline decoration-[var(--accent)] underline-offset-4"
                >
                  Create Workplace Account
                </button>
              </span>
            </div>
          </form>
        )}

        {/* TAB 2: REGISTER / CREATE ACCOUNT */}
        {activeTab === 'register' && (
          <div>
            {/* STEP 1: FORM DETAILS */}
            {regStep === 'form' && (
              <form onSubmit={handleInitiateRegister} className="space-y-3.5">
                <div className="bg-[var(--surface-2)] p-3 rounded-2xl border border-[var(--hairline)] text-xs text-[var(--ink-muted)]">
                  <div className="font-bold text-[var(--ink)] mb-0.5 flex items-center gap-1.5">
                    <Sparkles size={13} className="text-[var(--accent)]" />
                    <span>Manager & Workplace Registration</span>
                  </div>
                  Set up your business and store. We'll send an email code to verify your account.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                      Manager Name *
                    </label>
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g. Jordan Smith"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent)] min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                      Work Email *
                    </label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="jordan@mybusiness.com"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent)] min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-[var(--ink)]">
                      Password (min. 15 characters) *
                    </label>
                    {regPassword.length > 0 && (
                      <span className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-all duration-150 ${
                        regPassword.length >= 15 ? 'text-[var(--semantic-success)]' : 'text-[var(--semantic-danger-ink)]'
                      }`}>
                        {regPassword.length >= 15 ? (
                          <>
                            <Check size={12} strokeWidth={3} className="text-[var(--accent)]" />
                            <span>Requirement met</span>
                          </>
                        ) : (
                          <>
                            <X size={12} strokeWidth={3} className="text-[var(--semantic-danger-ink)]" />
                            <span>{15 - regPassword.length} more character{15 - regPassword.length > 1 ? 's' : ''}</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="At least 15 characters"
                      required
                      className={`w-full px-3.5 py-2.5 pr-20 rounded-xl bg-[var(--surface-2)] text-[var(--ink)] text-[16px] sm:text-sm focus:outline-none transition-all duration-150 min-h-[44px] ${
                        regPassword.length === 0
                          ? 'border border-[var(--hairline)] focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent)] focus:border-transparent'
                          : regPassword.length >= 15
                          ? 'border border-[var(--accent)] bg-[var(--surface-2)] focus:ring-2 focus:ring-[var(--accent-ring)]'
                          : 'border border-[var(--semantic-danger)]/50 bg-[var(--semantic-danger-bg)] focus:ring-2 focus:ring-rose-200'
                      }`}
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      {regPassword.length > 0 && (
                        regPassword.length >= 15 ? (
                          <div
                            className="w-6 h-6 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] flex items-center justify-center shadow-xs transition-all duration-200"
                            title="Password requirement fulfilled (15+ characters)"
                          >
                            <Check size={13} strokeWidth={3} />
                          </div>
                        ) : (
                          <div
                            className="w-6 h-6 rounded-full bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger-ink)] flex items-center justify-center shadow-xs transition-all duration-200"
                            title={`Must be at least 15 characters (${15 - regPassword.length} more needed)`}
                          >
                            <X size={13} strokeWidth={3} />
                          </div>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        className="cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink)] p-2 rounded-xl hover:bg-[var(--surface-3)] min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
                        title={showRegPassword ? 'Hide password' : 'Show password'}
                      >
                        {showRegPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  {/* Micro requirement indicator row */}
                  <div className="mt-1.5 flex items-center gap-1.5">
                    {regPassword.length === 0 ? (
                      <p className="text-[11px] text-[var(--ink-muted)] flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#9ca3af]" />
                        <span>Must be 15 or more characters</span>
                      </p>
                    ) : regPassword.length >= 15 ? (
                      <p className="text-[11px] font-semibold text-[var(--semantic-success)] flex items-center gap-1.5">
                        <CheckCircle2 size={13} className="text-[var(--accent)] shrink-0" strokeWidth={2.5} />
                        <span>Password meets length requirement (15+ characters)</span>
                      </p>
                    ) : (
                      <p className="text-[11px] font-medium text-[var(--semantic-danger-ink)] flex items-center gap-1.5">
                        <XCircle size={13} className="text-[var(--semantic-danger-ink)] shrink-0" strokeWidth={2.5} />
                        <span>Must be 15 or more characters ({15 - regPassword.length} more needed)</span>
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                    Business / Workplace Name
                  </label>
                  <input
                    type="text"
                    value={regWorkplaceName}
                    onChange={(e) => setRegWorkplaceName(e.target.value)}
                    placeholder="e.g. Green Meadow Market"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent)] min-h-[44px]"
                  />
                </div>

                <div className="pt-2 border-t border-[var(--hairline-soft)]">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-2 flex items-center gap-1.5">
                    <Store size={13} className="text-[var(--accent)]" />
                    <span>Initial Store / Location</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Store Location Name
                      </label>
                      <input
                        type="text"
                        value={regStoreName}
                        onChange={(e) => setRegStoreName(e.target.value)}
                        placeholder="e.g. Downtown Flagship"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent)] min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Location Code
                      </label>
                      <input
                        type="text"
                        value={regStoreCode}
                        onChange={(e) => setRegStoreCode(e.target.value)}
                        placeholder="e.g. DTWN"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-[16px] sm:text-sm uppercase font-mono focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent)] min-h-[44px]"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-semibold text-sm tracking-wide transition-all duration-150 active:scale-[0.97] min-h-[48px] flex items-center justify-center gap-2 mt-2"
                >
                  <span>{isSubmitting ? 'Sending Verification Code...' : 'Send Verification Code'}</span>
                  <ArrowRight size={16} />
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('signin');
                      setErrorMsg('');
                    }}
                    className="cursor-pointer text-xs font-bold text-[var(--accent)] hover:underline"
                  >
                    Already have an account? Sign In
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: EMAIL CODE VERIFICATION */}
            {regStep === 'verify' && (
              <form onSubmit={handleVerifyRegisterCode} className="space-y-4">
                <div className="bg-[var(--semantic-success-bg)] p-3 rounded-2xl border border-[var(--semantic-success)]/30 text-xs text-[var(--semantic-success)] flex items-center justify-between">
                  <div className="flex items-center gap-2 truncate">
                    <Mail size={16} className="shrink-0 text-[var(--accent)]" />
                    <span className="truncate">Code sent to: <strong>{regEmail}</strong></span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRegStep('form');
                      setErrorMsg('');
                    }}
                    className="cursor-pointer text-[11px] font-bold text-[var(--accent)] hover:underline shrink-0 ml-2"
                  >
                    Edit Email
                  </button>
                </div>

                <div className="text-center space-y-1">
                  <h3 className="text-sm font-bold text-[var(--ink)]">
                    Enter 6-Digit Email Code
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Check your inbox for the verification code sent to activate your account.
                  </p>
                </div>

                <div>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={regVerificationCode}
                    onChange={(e) => setRegVerificationCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    required
                    className="w-full px-4 py-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-center font-mono text-xl tracking-widest focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent)] min-h-[48px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm tracking-wide shadow-md shadow-[var(--shadow-float)] transition-all duration-150 active:scale-[0.98] min-h-[44px] flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Verifying & Setting Up...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      <span>Verify & Launch Workplace</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setRegStep('form');
                      setErrorMsg('');
                    }}
                    className="cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink)] font-semibold"
                  >
                    ← Back to Details
                  </button>

                  <button
                    type="button"
                    onClick={handleResendRegisterCode}
                    disabled={resendCooldown > 0 || isSubmitting}
                    className={`cursor-pointer font-medium ${
                      resendCooldown > 0 ? 'text-[var(--ink-muted)]' : 'text-[var(--accent)] hover:underline font-bold'
                    }`}
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Clean Discrete Footer */}
        <div className="mt-5 pt-3.5 border-t border-[var(--hairline)] flex items-center justify-center text-xs text-[var(--ink-subtle)]">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-subtle)]">
            <ShieldCheck size={13} className="text-[var(--accent)]" />
            <span>Encrypted Authentication &amp; Verification</span>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-[#1c1917]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="bg-[var(--canvas)] rounded-t-[var(--r-xxl)] sm:rounded-[var(--r-xxl)] max-w-md w-full max-h-[92dvh] sm:max-h-[88vh] flex flex-col shadow-2xl border border-[var(--hairline)] overflow-hidden animate-slide-up sm:animate-scale-up">
            {/* Grab handle for mobile bottom sheet */}
            <div className="w-10 h-1 bg-[var(--hairline-strong)] rounded-full mx-auto my-2 sm:hidden shrink-0" />

            {/* Pinned Sticky Header */}
            <div className="sticky top-0 z-20 bg-[var(--canvas)] px-4 sm:px-6 pt-3 pb-3 border-b border-[var(--hairline)] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--canvas-soft)] border border-[var(--hairline)] text-[var(--ink)] flex items-center justify-center shrink-0">
                  <Mail size={16} className="text-[var(--ink-muted)]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm xs:text-base sm:text-lg font-medium text-[var(--ink)] leading-tight truncate">
                    Reset Password
                  </h3>
                  <p className="text-[11px] text-[var(--ink-subtle)] font-medium truncate">
                    We will send a 6-digit code to your email
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="cursor-pointer p-2 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--hairline-strong)]/40 text-[var(--ink-muted)] min-w-[44px] min-h-[44px] flex items-center justify-center transition-colors shrink-0"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] touch-scroll">
              <ClerkForgotPassword
                initialEmail={signInEmail}
                onSuccess={handleForgotSuccess}
                onCancel={() => setShowForgotModal(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
