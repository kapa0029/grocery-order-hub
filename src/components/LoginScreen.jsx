import React, { useState, useEffect } from 'react';
import { ShoppingBag, ShieldCheck, ArrowRight, Store, CheckCircle2, Lock, Eye, EyeOff, UserPlus, LogIn, Sparkles, Building, RefreshCw, KeyRound, X, Mail } from 'lucide-react';
import { SignIn as ClerkSignIn } from '@clerk/clerk-react';
import { useAuthContext } from '../context/AuthContext';
import { ClerkForgotPassword } from './ClerkForgotPassword';

export function LoginScreen({ onLoginSuccess }) {
  const { loginWithEmail, loginWithClerk, registerManager, cleanResetSystem, clerkPubKey, saveClerkKey, stores } = useAuthContext();
  
  const [activeTab, setActiveTab] = useState('signin'); // 'signin' | 'register'
  
  // Sign In State
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot Password / Emergency Recovery State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotMode, setForgotMode] = useState('clerk'); // 'clerk' | 'pin'
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotPin, setForgotPin] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotError, setForgotError] = useState('');

  // Register Workplace State (Manager setup)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regWorkplaceName, setRegWorkplaceName] = useState('');
  const [regStoreName, setRegStoreName] = useState('');
  const [regStoreCode, setRegStoreCode] = useState('');
  const [regStoreAddress, setRegStoreAddress] = useState('');
  const [regStorePhone, setRegStorePhone] = useState('');

  // UI state
  const [showClerkKeyModal, setShowClerkKeyModal] = useState(false);
  const [tempClerkKey, setTempClerkKey] = useState(clerkPubKey || '');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [systemStatus, setSystemStatus] = useState(null);

  // Check system status on mount
  useEffect(() => {
    fetch('/api/system/status')
      .then((res) => res.json())
      .then((data) => {
        setSystemStatus(data);
        if (data && data.storeCount === 0 && data.memberCount === 0) {
          setActiveTab('register');
        }
      })
      .catch(() => {});
  }, [stores]);

  const handleSignInSubmit = async (e) => {
    e.preventDefault();
    if (!signInEmail.trim() || !signInPassword) {
      setErrorMsg('Please enter both email and password');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const user = await loginWithEmail(signInEmail.trim(), signInPassword);
      if (onLoginSuccess) onLoginSuccess(user);
    } catch (err) {
      setErrorMsg(err.message || 'Invalid email or password');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!regEmail.trim() || !regPassword || !regName.trim()) {
      setErrorMsg('Please provide Name, Email, and Password');
      return;
    }
    if (regPassword.length < 4) {
      setErrorMsg('Password must be at least 4 characters');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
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
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCleanReset = async () => {
    if (!window.confirm('Clear all demo data and start with a completely fresh system?')) return;
    setIsSubmitting(true);
    try {
      await cleanResetSystem();
      setSuccessMsg('System reset to clean slate! You can now create your manager account and custom stores.');
      setActiveTab('register');
    } catch (err) {
      setErrorMsg('Failed to reset: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveClerkKeySubmit = (e) => {
    e.preventDefault();
    saveClerkKey(tempClerkKey);
    setShowClerkKeyModal(false);
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !forgotPin.trim() || !forgotNewPassword) {
      setForgotError('Please fill in all recovery fields');
      return;
    }

    setIsSubmitting(true);
    setForgotError('');
    try {
      const res = await fetch('/api/auth/reset-manager-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotEmail.trim(),
          recoveryPin: forgotPin.trim(),
          newPassword: forgotNewPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset password');
      }

      setShowForgotModal(false);
      setSignInEmail(forgotEmail.trim());
      setSignInPassword('');
      setSuccessMsg('Manager password reset successfully! Please log in with your new password.');
      setForgotPin('');
      setForgotNewPassword('');
    } catch (err) {
      setForgotError(err.message || 'Recovery failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenForgot = () => {
    setForgotEmail(signInEmail);
    setForgotError('');
    const hasClerk = Boolean(clerkPubKey && clerkPubKey.startsWith('pk_'));
    setForgotMode(hasClerk ? 'clerk' : 'pin');
    setShowForgotModal(true);
  };

  const handleClerkForgotSuccess = async (email, name) => {
    setShowForgotModal(false);
    setSuccessMsg('Password reset successfully via Clerk! Welcome back.');
    try {
      const user = await loginWithClerk(email, name);
      if (onLoginSuccess) onLoginSuccess(user);
    } catch (err) {
      console.warn('Post-reset Clerk login error:', err);
    }
  };

  const handleQuickSaveClerkKey = (e) => {
    e.preventDefault();
    const trimmed = tempClerkKey.trim();
    if (!trimmed.startsWith('pk_')) {
      setErrorMsg('Please enter a valid Clerk publishable key starting with pk_test_ or pk_live_');
      return;
    }
    saveClerkKey(trimmed);
    setSuccessMsg('Clerk key activated! Loading automated email reset sign in...');
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#f2f0eb] flex flex-col justify-between p-4 sm:p-6 text-[#212121]">
      {/* Top Banner / Brand */}
      <div className="w-full max-w-md mx-auto pt-3 sm:pt-6 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#1E3932] text-white shadow-md shadow-[#1E3932]/20 mb-2 sm:mb-3 border-2 border-[#006241]">
          <ShoppingBag size={26} className="text-[#d4e9e2]" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E3932]">
          OrderHub
        </h1>
        <p className="text-xs sm:text-sm font-medium text-[#4b5563] mt-1">
          Universal Workplace Pre-Order & Pickup Management
        </p>

        {/* Persistent Session Notice */}
        <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d4e9e2] text-[#006241] text-xs font-semibold">
          <CheckCircle2 size={13} className="shrink-0" />
          <span>Secure authentication • Remember device active</span>
        </div>
      </div>

      {/* Main Card */}
      <div className="w-full max-w-md mx-auto my-auto bg-white rounded-3xl p-5 sm:p-8 shadow-sm border border-[#e2dfd9] mt-4 mb-4">
        {/* Navigation Tabs (Sign In vs Clerk Free vs Create Workplace) */}
        <div className="flex items-center p-1 bg-[#f2f0eb] rounded-2xl mb-5 border border-[#e2dfd9]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('signin');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`cursor-pointer flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 min-h-[40px] ${
              activeTab === 'signin'
                ? 'bg-white text-[#1E3932] shadow-sm'
                : 'text-[#6b7280] hover:text-[#111827]'
            }`}
          >
            <LogIn size={13} />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('clerk');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`cursor-pointer flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 min-h-[40px] ${
              activeTab === 'clerk'
                ? 'bg-white text-[#1E3932] shadow-sm'
                : 'text-[#6b7280] hover:text-[#111827]'
            }`}
            title="Free automated email password resets"
          >
            <ShieldCheck size={13} className="text-[#00754A]" />
            <span>Clerk Free</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('register');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`cursor-pointer flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 min-h-[40px] ${
              activeTab === 'register'
                ? 'bg-white text-[#1E3932] shadow-sm'
                : 'text-[#6b7280] hover:text-[#111827]'
            }`}
          >
            <UserPlus size={13} />
            <span>Workplace</span>
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
            {successMsg}
          </div>
        )}

        {/* TAB 1: SIGN IN */}
        {activeTab === 'signin' && (
          <form onSubmit={handleSignInSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#374151] mb-1.5">
                Work / Login Email
              </label>
              <input
                type="email"
                value={signInEmail}
                onChange={(e) => setSignInEmail(e.target.value)}
                placeholder="name@workplace.com"
                required
                className="w-full px-4 py-3 rounded-2xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] focus:border-transparent transition-all min-h-[44px]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-[#374151]">
                  Password / Passcode
                </label>
                <button
                  type="button"
                  onClick={handleOpenForgot}
                  className="cursor-pointer text-[11px] font-bold text-[#00754A] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-4 py-3 pr-11 rounded-2xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] focus:border-transparent transition-all min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#111827] p-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[#00754A] hover:bg-[#006241] text-white font-bold text-sm tracking-wide shadow-md shadow-[#00754A]/25 transition-all duration-150 active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-2 mt-2"
            >
              <span>{isSubmitting ? 'Signing In...' : 'Sign In to Workplace'}</span>
              <ArrowRight size={16} />
            </button>

            <div className="text-center pt-2 space-y-1">
              <span className="text-xs text-[#6b7280] block">
                Want automated email password reset links?{' '}
                <button
                  type="button"
                  onClick={() => setActiveTab('clerk')}
                  className="cursor-pointer font-bold text-[#00754A] hover:underline"
                >
                  Use Clerk Free Tier
                </button>
              </span>
              <span className="text-xs text-[#6b7280] block">
                Setting up a new store or business?{' '}
                <button
                  type="button"
                  onClick={() => setActiveTab('register')}
                  className="cursor-pointer font-bold text-[#00754A] hover:underline"
                >
                  Create Workplace
                </button>
              </span>
            </div>
          </form>
        )}

        {/* TAB 2: CLERK FREE TIER (AUTOMATED EMAIL PASSWORD RESETS) */}
        {activeTab === 'clerk' && (
          <div className="space-y-4">
            {clerkPubKey && clerkPubKey.startsWith('pk_') ? (
              <div className="flex flex-col items-center">
                <div className="w-full mb-3 flex items-center justify-between text-xs text-[#6b7280] bg-[#f7f6f2] p-2.5 rounded-xl border border-[#e2dfd9]">
                  <span className="font-semibold text-[#00754A] flex items-center gap-1">
                    <CheckCircle2 size={13} />
                    Clerk Active (Free Email Reset Links)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowClerkKeyModal(true)}
                    className="cursor-pointer text-[11px] text-[#4b5563] hover:underline font-bold"
                  >
                    Change Key
                  </button>
                </div>
                <div className="w-full flex justify-center">
                  <ClerkSignIn
                    routing="hash"
                    appearance={{
                      elements: {
                        rootBox: 'w-full',
                        card: 'shadow-none border-0 p-0 bg-transparent w-full',
                        formButtonPrimary: 'bg-[#00754A] hover:bg-[#006241] rounded-full text-sm font-bold min-h-[44px]',
                        footerActionLink: 'text-[#00754A] font-bold hover:underline'
                      }
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-center">
                <div className="w-12 h-12 rounded-full bg-[#d4e9e2] text-[#006241] flex items-center justify-center mx-auto">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1E3932]">
                    Clerk Free Tier Setup (Option 2)
                  </h3>
                  <p className="text-xs text-[#4b5563] mt-1 max-w-sm mx-auto">
                    Get free automated email password reset links, magic codes, and Google sign-in (Free tier includes up to 10,000 monthly active users at $0).
                  </p>
                </div>

                <div className="bg-[#f7f6f2] p-4 rounded-2xl border border-[#e2dfd9] text-left text-xs space-y-2 text-[#374151]">
                  <div className="font-bold text-[#1E3932]">2-Step Free Setup:</div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#00754A] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">1</span>
                    <span>Sign up free at <a href="https://clerk.com" target="_blank" rel="noreferrer" className="text-[#00754A] font-bold underline">clerk.com</a></span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#00754A] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">2</span>
                    <span>Copy your <strong>Publishable Key</strong> (<code className="bg-white px-1.5 py-0.5 rounded text-[#006241] font-mono">pk_test_...</code>) and paste it below:</span>
                  </div>
                </div>

                <form onSubmit={handleQuickSaveClerkKey} className="space-y-3">
                  <input
                    type="text"
                    value={tempClerkKey}
                    onChange={(e) => setTempClerkKey(e.target.value)}
                    placeholder="pk_test_..."
                    required
                    className="w-full px-4 py-3 rounded-2xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[#00754A] hover:bg-[#006241] text-white font-bold text-sm tracking-wide shadow-md shadow-[#00754A]/25 transition-all active:scale-[0.97] min-h-[44px]"
                  >
                    Activate Clerk Free Tier
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: REGISTER WORKPLACE (MANAGER ONBOARDING) */}
        {activeTab === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
            <div className="bg-[#f7f6f2] p-3 rounded-2xl border border-[#e2dfd9] text-xs text-[#4b5563]">
              <div className="font-bold text-[#1E3932] mb-0.5 flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#00754A]" />
                <span>Manager & Workplace Setup</span>
              </div>
              Register your account as the Store/Workplace Manager and set up your initial location.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1">
                  Manager Name *
                </label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g. Jordan Smith"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1">
                  Work Email *
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="jordan@mybusiness.com"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#374151] mb-1">
                Create Manager Password *
              </label>
              <input
                type="password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="At least 4 characters"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#374151] mb-1">
                Business / Workplace Name
              </label>
              <input
                type="text"
                value={regWorkplaceName}
                onChange={(e) => setRegWorkplaceName(e.target.value)}
                placeholder="e.g. Green Meadow Market"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
              />
            </div>

            <div className="pt-2 border-t border-[#f0eee9]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6b7280] mb-2 flex items-center gap-1.5">
                <Store size={13} className="text-[#00754A]" />
                <span>Initial Store / Fulfillment Location</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1">
                    Store Location Name
                  </label>
                  <input
                    type="text"
                    value={regStoreName}
                    onChange={(e) => setRegStoreName(e.target.value)}
                    placeholder="e.g. Downtown Flagship"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1">
                    Location Code
                  </label>
                  <input
                    type="text"
                    value={regStoreCode}
                    onChange={(e) => setRegStoreCode(e.target.value)}
                    placeholder="e.g. DTWN"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm uppercase font-mono focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[#1E3932] hover:bg-[#162a25] text-white font-bold text-sm tracking-wide shadow-md shadow-[#1E3932]/25 transition-all duration-150 active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-2 mt-2"
            >
              <span>{isSubmitting ? 'Creating Workplace...' : 'Create Workplace & Launch'}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        )}

        {/* Clean Slate & Reset Option */}
        <div className="mt-5 pt-3.5 border-t border-[#f0eee9] flex items-center justify-between text-xs text-[#6b7280]">
          <button
            type="button"
            onClick={handleCleanReset}
            disabled={isSubmitting}
            className="cursor-pointer text-[#8b9193] hover:text-rose-600 font-semibold flex items-center gap-1 transition-colors"
            title="Purge demo accounts & stores"
          >
            <RefreshCw size={12} />
            <span>Reset Demo Data</span>
          </button>

          <button
            type="button"
            onClick={() => setShowClerkKeyModal(true)}
            className="cursor-pointer font-bold text-[#006241] hover:underline"
          >
            {clerkPubKey ? 'Clerk Key Configured ✓' : 'Set Clerk Key'}
          </button>
        </div>
      </div>

      {/* Clerk Publishable Key Modal */}
      {showClerkKeyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-[#e2dfd9]">
            <h3 className="text-lg font-bold text-[#1E3932] mb-1">
              Clerk Publishable Key
            </h3>
            <p className="text-xs text-[#5a6265] mb-4">
              Enter your free Clerk publishable key (<code className="bg-[#f2f0eb] px-1 py-0.5 rounded text-[#006241]">pk_test_...</code>) to link external Clerk authentication.
            </p>
            <form onSubmit={handleSaveClerkKeySubmit} className="space-y-4">
              <div>
                <input
                  type="text"
                  value={tempClerkKey}
                  onChange={(e) => setTempClerkKey(e.target.value)}
                  placeholder="pk_test_..."
                  className="w-full px-4 py-3 rounded-2xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                />
              </div>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowClerkKeyModal(false)}
                  className="cursor-pointer px-5 py-2.5 rounded-full border border-[#d1d5db] text-xs font-bold text-[#4b5563] hover:bg-[#f2f0eb] min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer px-6 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-xs font-bold text-white min-h-[44px]"
                >
                  Save Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Forgot Password / Master Recovery Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full max-h-[90dvh] flex flex-col shadow-2xl border border-[#e2dfd9] overflow-hidden">
            {/* Grab handle for mobile bottom sheet */}
            <div className="w-12 h-1.5 bg-[#d1d5db] rounded-full mx-auto my-2 sm:hidden shrink-0" />

            {/* Pinned Sticky Header */}
            <div className="sticky top-0 z-20 bg-white px-5 sm:px-6 pt-3 pb-3 border-b border-[#f0eee9] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#1E3932] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <KeyRound size={17} className="text-[#d4e9e2]" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#1E3932] leading-tight">
                    Reset Workplace Password
                  </h3>
                  <p className="text-[11px] text-[#5a6265] font-medium">
                    Automated email reset or offline master recovery
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="cursor-pointer p-2 rounded-full hover:bg-[#f2f0eb] text-[#6b7280] min-w-[44px] min-h-[44px] flex items-center justify-center transition-colors"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              {/* Recovery Method Tabs */}
              {clerkPubKey && clerkPubKey.startsWith('pk_') ? (
                <div className="flex items-center p-1 bg-[#f2f0eb] rounded-2xl border border-[#e2dfd9]">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode('clerk');
                      setForgotError('');
                    }}
                    className={`cursor-pointer flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 min-h-[40px] ${
                      forgotMode === 'clerk'
                        ? 'bg-white text-[#1E3932] shadow-sm'
                        : 'text-[#6b7280] hover:text-[#111827]'
                    }`}
                  >
                    <Mail size={13} className="text-[#00754A]" />
                    <span>Email Code (Clerk)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode('pin');
                      setForgotError('');
                    }}
                    className={`cursor-pointer flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 min-h-[40px] ${
                      forgotMode === 'pin'
                        ? 'bg-white text-[#1E3932] shadow-sm'
                        : 'text-[#6b7280] hover:text-[#111827]'
                    }`}
                  >
                    <KeyRound size={13} />
                    <span>Master PIN</span>
                  </button>
                </div>
              ) : null}

              {/* CLERK RESET MODE */}
              {forgotMode === 'clerk' && clerkPubKey && clerkPubKey.startsWith('pk_') && (
                <ClerkForgotPassword
                  initialEmail={forgotEmail}
                  onSuccess={handleClerkForgotSuccess}
                  onSwitchToMasterPin={() => setForgotMode('pin')}
                  onCancel={() => setShowForgotModal(false)}
                />
              )}

              {/* EMERGENCY MASTER PIN MODE */}
              {(forgotMode === 'pin' || !clerkPubKey || !clerkPubKey.startsWith('pk_')) && (
                <div className="space-y-4">
                  {!clerkPubKey || !clerkPubKey.startsWith('pk_') ? (
                    <div className="bg-[#f7f6f2] p-3 rounded-2xl border border-[#e2dfd9] text-xs text-[#4b5563] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#1E3932] flex items-center gap-1">
                          <ShieldCheck size={14} className="text-[#00754A]" />
                          Clerk Automated Email Resets
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setShowForgotModal(false);
                            setShowClerkKeyModal(true);
                          }}
                          className="cursor-pointer text-[11px] font-bold text-[#00754A] hover:underline"
                        >
                          Set Clerk Key
                        </button>
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        To receive automated 6-digit email reset codes, add your free Clerk key. You can also reset instantly below using your Emergency Master PIN.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-[#f7f6f2] p-3 rounded-2xl border border-[#e2dfd9] text-xs text-[#5a6265]">
                      Reset your manager password instantly using your emergency workplace Master PIN (Default: <code className="bg-white px-1.5 py-0.5 rounded font-mono font-bold text-[#00754A] border border-[#e2dfd9]">3636</code>).
                    </div>
                  )}

                  {forgotError && (
                    <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                      {forgotError}
                    </div>
                  )}

                  <form onSubmit={handleForgotSubmit} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-[#374151] mb-1">
                        Manager Email
                      </label>
                      <input
                        type="email"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="manager@workplace.com"
                        required
                        className="w-full px-4 py-3 rounded-2xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#374151] mb-1">
                        Emergency Master Recovery PIN
                      </label>
                      <input
                        type="password"
                        maxLength={6}
                        value={forgotPin}
                        onChange={(e) => setForgotPin(e.target.value)}
                        placeholder="3636"
                        required
                        className="w-full px-4 py-3 rounded-2xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-[16px] sm:text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#374151] mb-1">
                        New Manager Password
                      </label>
                      <input
                        type="password"
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        placeholder="At least 4 characters"
                        required
                        className="w-full px-4 py-3 rounded-2xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2">
                      {clerkPubKey && clerkPubKey.startsWith('pk_') ? (
                        <button
                          type="button"
                          onClick={() => setForgotMode('clerk')}
                          className="cursor-pointer text-xs font-bold text-[#00754A] hover:underline flex items-center gap-1"
                        >
                          <Mail size={13} />
                          <span>Use Email Code instead</span>
                        </button>
                      ) : (
                        <div />
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowForgotModal(false)}
                          className="cursor-pointer px-4 py-2.5 rounded-full border border-[#d1d5db] text-xs font-bold text-[#4b5563] hover:bg-[#f2f0eb] min-h-[44px]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="cursor-pointer px-5 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-xs font-bold text-white shadow-sm transition-all duration-150 active:scale-[0.98] min-h-[44px]"
                        >
                          {isSubmitting ? 'Updating...' : 'Set New Password'}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <footer className="w-full text-center py-2 text-xs text-[#6b7280]">
        OrderHub • Multi-Location Workplace Operations
      </footer>
    </div>
  );
}
