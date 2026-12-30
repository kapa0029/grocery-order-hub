import React, { useState, useEffect } from 'react';
import { useSignIn, useClerk } from '@clerk/clerk-react';
import { Mail, Eye, EyeOff, CheckCircle2, ArrowRight, RefreshCw, AlertCircle, Check, X, XCircle } from 'lucide-react';

export function ClerkForgotPassword({ initialEmail = '', onSuccess, onCancel }) {
  const { isLoaded, signIn, setActive } = useSignIn();
  const clerk = useClerk();

  const [step, setStep] = useState('request_code'); // 'request_code' | 'verify_and_reset' | 'success'
  const [email, setEmail] = useState(initialEmail || '');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Countdown timer for resend code
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Step 1: Send 6-digit password reset code to user's email
  const handleRequestCode = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your workplace email address');
      return;
    }
    if (!isLoaded || !signIn) {
      setError('Authentication service is still initializing. Please try again.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: email.trim(),
      });
      setStep('verify_and_reset');
      setResendCooldown(30);
    } catch (err) {
      console.error('Clerk password reset request error:', err);
      const msg = err.errors?.[0]?.longMessage || err.errors?.[0]?.message || err.message || 'Failed to send password reset code';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Resend 6-digit verification code
  const handleResendCode = async () => {
    if (resendCooldown > 0 || !isLoaded || !signIn) return;
    setIsLoading(true);
    setError('');

    try {
      await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: email.trim(),
      });
      setResendCooldown(45);
    } catch (err) {
      console.error('Clerk resend code error:', err);
      const msg = err.errors?.[0]?.longMessage || err.errors?.[0]?.message || err.message || 'Failed to resend code';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: Verify 6-digit code and save new password
  const handleVerifyAndReset = async (e) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('Please enter the 6-digit verification code from your email');
      return;
    }
    if (!newPassword) {
      setError('Please enter your new password');
      return;
    }
    if (newPassword.length < 15) {
      setError('Password must be at least 15 characters long for security');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (!isLoaded || !signIn) {
      setError('Authentication service is unavailable. Please try again.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code: code.trim(),
        password: newPassword,
      });

      if (result.status === 'complete') {
        // Activate Clerk authenticated session first so we have a verified Clerk JWT
        if (setActive && result.createdSessionId) {
          await setActive({ session: result.createdSessionId });
        }

        const clerkToken = clerk?.session ? await clerk.session.getToken().catch(() => null) : null;

        // Sync new password with backend SQLite store_members table
        try {
          const headers = { 'Content-Type': 'application/json' };
          if (clerkToken) {
            headers['Authorization'] = `Bearer ${clerkToken}`;
          }
          await fetch('/api/auth/clerk-reset-password', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              email: email.trim(),
              newPassword
            })
          });
        } catch (syncErr) {
          console.warn('Backend password sync error (non-fatal):', syncErr);
        }

        setStep('success');

        // Let user see success message before navigating/closing
        setTimeout(() => {
          if (onSuccess) {
            onSuccess(email.trim(), email.trim().split('@')[0]);
          }
        }, 1500);
      } else {
        setError(`Password reset requires additional step: ${result.status}`);
      }
    } catch (err) {
      console.error('Clerk verify password error:', err);
      const msg = err.errors?.[0]?.longMessage || err.errors?.[0]?.message || err.message || 'Failed to reset password. Please check the code.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Informative Header / Step Indicator */}
      <div className="bg-[var(--surface-2)] p-3 rounded-2xl border border-[var(--hairline)] flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center font-bold text-[11px]">
            {step === 'request_code' ? '1' : step === 'verify_and_reset' ? '2' : '✓'}
          </div>
          <span className="font-semibold text-[var(--ink)]">
            {step === 'request_code' && 'Enter your email for reset code'}
            {step === 'verify_and_reset' && 'Enter 6-digit code & new password'}
            {step === 'success' && 'Password updated successfully!'}
          </span>
        </div>
        <span className="text-[11px] font-bold text-[var(--semantic-success)] bg-[var(--semantic-success-bg)] px-2.5 py-0.5 rounded-full">
          Secure Reset
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-[var(--semantic-danger-bg)] border border-[var(--semantic-danger)]/30 text-[var(--semantic-danger-ink)] text-xs font-medium flex items-start gap-2">
          <AlertCircle size={15} className="shrink-0 mt-0.5 text-[var(--semantic-danger-ink)]" />
          <div className="flex-1">{error}</div>
        </div>
      )}

      {/* STEP 1: REQUEST CODE */}
      {step === 'request_code' && (
        <form onSubmit={handleRequestCode} className="space-y-3.5">
          <p className="text-xs text-[var(--ink-muted)]">
            Enter your workplace login email. Clerk will instantly send an automated 6-digit verification code to your inbox.
          </p>

          <div>
            <label className="block text-xs font-bold text-[var(--ink)] mb-1">
              Work / Login Email
            </label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@workplace.com"
                required
                className="w-full px-4 py-3 pl-10 rounded-2xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] focus:border-transparent min-h-[44px]"
              />
              <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm tracking-wide shadow-md shadow-[var(--shadow-float)] transition-all duration-150 active:scale-[0.98] min-h-[44px] flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                <span>Sending Code...</span>
              </>
            ) : (
              <>
                <span>Send Reset Code to Email</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      )}

      {/* STEP 2: VERIFY CODE & SET NEW PASSWORD */}
      {step === 'verify_and_reset' && (
        <form onSubmit={handleVerifyAndReset} className="space-y-3.5">
          <div className="bg-[var(--semantic-success-bg)] p-3 rounded-2xl border border-[var(--semantic-success)]/30 text-xs text-[var(--semantic-success)] flex items-center justify-between">
            <div className="flex items-center gap-1.5 truncate">
              <Mail size={14} className="shrink-0" />
              <span className="truncate">Code sent to: <strong>{email}</strong></span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep('request_code');
                setCode('');
                setError('');
              }}
              className="cursor-pointer text-[11px] font-bold text-[var(--semantic-success)] hover:underline shrink-0 ml-2"
            >
              Change
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--ink)] mb-1">
              6-Digit Verification Code
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              required
              className="w-full px-4 py-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-center font-mono text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] min-h-[48px]"
            />
          </div>

          {/* New Password Field */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-[var(--ink)]">
                New Password (minimum 15 characters) *
              </label>
              {newPassword.length > 0 && (
                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-all duration-150 ${
                  newPassword.length >= 15 ? 'text-[var(--semantic-success)]' : 'text-[var(--semantic-danger-ink)]'
                }`}>
                  {newPassword.length >= 15 ? (
                    <>
                      <Check size={12} strokeWidth={3} className="text-[var(--accent-blue)]" />
                      <span>Requirement met</span>
                    </>
                  ) : (
                    <>
                      <X size={12} strokeWidth={3} className="text-[var(--semantic-danger-ink)]" />
                      <span>{15 - newPassword.length} more character{15 - newPassword.length > 1 ? 's' : ''}</span>
                    </>
                  )}
                </span>
              )}
            </div>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 15 characters"
                required
                className={`w-full px-4 py-3 pr-20 rounded-2xl bg-[var(--surface-2)] text-[var(--ink)] text-[16px] sm:text-sm focus:outline-none transition-all duration-150 min-h-[44px] ${
                  newPassword.length === 0
                    ? 'border border-[var(--hairline)] focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] focus:border-transparent'
                    : newPassword.length >= 15
                    ? 'border border-[var(--accent-blue)] bg-[var(--surface-2)] focus:ring-2 focus:ring-[var(--accent-blue-ring)]'
                    : 'border border-[var(--semantic-danger)]/50 bg-[var(--semantic-danger-bg)] focus:ring-2 focus:ring-rose-200'
                }`}
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {newPassword.length > 0 && (
                  newPassword.length >= 15 ? (
                    <div
                      className="w-6 h-6 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] flex items-center justify-center shadow-xs transition-all duration-200"
                      title="Password requirement fulfilled (15+ characters)"
                    >
                      <Check size={13} strokeWidth={3} />
                    </div>
                  ) : (
                    <div
                      className="w-6 h-6 rounded-full bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger-ink)] flex items-center justify-center shadow-xs transition-all duration-200"
                      title={`Must be at least 15 characters (${15 - newPassword.length} more needed)`}
                    >
                      <X size={13} strokeWidth={3} />
                    </div>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink)] p-2 rounded-lg hover:bg-[var(--surface-3)] min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
                  title={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {/* Micro requirement indicator row */}
            <div className="mt-1.5 flex items-center gap-1.5">
              {newPassword.length === 0 ? (
                <p className="text-[11px] text-[var(--ink-muted)] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#9ca3af]" />
                  <span>Must be 15 or more characters</span>
                </p>
              ) : newPassword.length >= 15 ? (
                <p className="text-[11px] font-semibold text-[var(--semantic-success)] flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-[var(--accent-blue)] shrink-0" strokeWidth={2.5} />
                  <span>Password meets length requirement (15+ characters)</span>
                </p>
              ) : (
                <p className="text-[11px] font-medium text-[var(--semantic-danger-ink)] flex items-center gap-1.5">
                  <XCircle size={13} className="text-[var(--semantic-danger-ink)] shrink-0" strokeWidth={2.5} />
                  <span>Must be 15 or more characters ({15 - newPassword.length} more needed)</span>
                </p>
              )}
            </div>
          </div>

          {/* Confirm Password Field */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-[var(--ink)]">
                Confirm New Password *
              </label>
              {confirmPassword.length > 0 && (
                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-all duration-150 ${
                  confirmPassword === newPassword && newPassword.length >= 15 ? 'text-[var(--semantic-success)]' : 'text-[var(--semantic-danger-ink)]'
                }`}>
                  {confirmPassword === newPassword && newPassword.length >= 15 ? (
                    <>
                      <Check size={12} strokeWidth={3} className="text-[var(--accent-blue)]" />
                      <span>Passwords match</span>
                    </>
                  ) : (
                    <>
                      <X size={12} strokeWidth={3} className="text-[var(--semantic-danger-ink)]" />
                      <span>Does not match</span>
                    </>
                  )}
                </span>
              )}
            </div>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                required
                className={`w-full px-4 py-3 pr-20 rounded-2xl bg-[var(--surface-2)] text-[var(--ink)] text-[16px] sm:text-sm focus:outline-none transition-all duration-150 min-h-[44px] ${
                  confirmPassword.length === 0
                    ? 'border border-[var(--hairline)] focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] focus:border-transparent'
                    : confirmPassword === newPassword && newPassword.length >= 15
                    ? 'border border-[var(--accent-blue)] bg-[var(--surface-2)] focus:ring-2 focus:ring-[var(--accent-blue-ring)]'
                    : 'border border-[var(--semantic-danger)]/50 bg-[var(--semantic-danger-bg)] focus:ring-2 focus:ring-rose-200'
                }`}
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {confirmPassword.length > 0 && (
                  confirmPassword === newPassword && newPassword.length >= 15 ? (
                    <div
                      className="w-6 h-6 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] flex items-center justify-center shadow-xs transition-all duration-200"
                      title="Passwords match perfectly"
                    >
                      <Check size={13} strokeWidth={3} />
                    </div>
                  ) : (
                    <div
                      className="w-6 h-6 rounded-full bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger-ink)] flex items-center justify-center shadow-xs transition-all duration-200"
                      title="Passwords do not match yet"
                    >
                      <X size={13} strokeWidth={3} />
                    </div>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink)] p-2 rounded-lg hover:bg-[var(--surface-3)] min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
                  title={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {/* Micro confirmation indicator row */}
            <div className="mt-1.5 flex items-center gap-1.5">
              {confirmPassword.length === 0 ? (
                <p className="text-[11px] text-[var(--ink-muted)] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#9ca3af]" />
                  <span>Re-enter your password to confirm</span>
                </p>
              ) : confirmPassword === newPassword && newPassword.length >= 15 ? (
                <p className="text-[11px] font-semibold text-[var(--semantic-success)] flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-[var(--accent-blue)] shrink-0" strokeWidth={2.5} />
                  <span>Passwords match</span>
                </p>
              ) : (
                <p className="text-[11px] font-medium text-[var(--semantic-danger-ink)] flex items-center gap-1.5">
                  <XCircle size={13} className="text-[var(--semantic-danger-ink)] shrink-0" strokeWidth={2.5} />
                  <span>Passwords do not match</span>
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm tracking-wide shadow-md shadow-[var(--shadow-float)] transition-all duration-150 active:scale-[0.98] min-h-[48px] flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                <span>Verifying & Resetting...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={16} />
                <span>Reset Password & Sign In</span>
              </>
            )}
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={handleResendCode}
              disabled={resendCooldown > 0 || isLoading}
              className={`cursor-pointer text-xs font-medium ${
                resendCooldown > 0 ? 'text-[var(--ink-muted)]' : 'text-[var(--accent-blue)] hover:underline font-bold'
              }`}
            >
              {resendCooldown > 0
                ? `Didn't get the code? Resend in ${resendCooldown}s`
                : "Didn't get the code? Resend email code"}
            </button>
          </div>
        </form>
      )}

      {/* STEP 3: SUCCESS */}
      {step === 'success' && (
        <div className="py-6 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-[var(--semantic-success-bg)] text-[var(--accent-blue)] flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 size={32} />
          </div>
          <h4 className="text-base font-bold text-[var(--ink)]">
            Password Reset Successful!
          </h4>
          <p className="text-xs text-[var(--ink-muted)] max-w-xs mx-auto">
            Your new password is now active. Launching your OrderHub workplace dashboard...
          </p>
        </div>
      )}

      {/* Back to Sign In */}
      {step !== 'success' && (
        <div className="pt-3 border-t border-[var(--hairline-soft)] flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer text-[var(--accent-blue)] hover:underline font-bold flex items-center gap-1 min-h-[44px]"
          >
            ← Back to Sign In
          </button>

          {step === 'verify_and_reset' && (
            <button
              type="button"
              onClick={() => {
                setStep('request_code');
                setCode('');
                setError('');
              }}
              className="cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink)] font-semibold min-h-[44px]"
            >
              Re-enter Email
            </button>
          )}
        </div>
      )}
    </div>
  );
}
