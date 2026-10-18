import React, { useState, useEffect } from 'react';
import { useSignIn } from '@clerk/clerk-react';
import { Mail, KeyRound, Eye, EyeOff, CheckCircle2, ArrowRight, RefreshCw, AlertCircle } from 'lucide-react';

export function ClerkForgotPassword({ initialEmail = '', onSuccess, onSwitchToMasterPin, onCancel }) {
  const { isLoaded, signIn, setActive } = useSignIn();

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
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long for security');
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
        // Sync new password with backend SQLite store_members table
        try {
          await fetch('/api/auth/clerk-reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: email.trim(),
              newPassword
            })
          });
        } catch (syncErr) {
          console.warn('Backend password sync error (non-fatal):', syncErr);
        }

        // Activate Clerk authenticated session
        if (setActive && result.createdSessionId) {
          await setActive({ session: result.createdSessionId });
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
      <div className="bg-[#f7f6f2] p-3 rounded-2xl border border-[#e2dfd9] flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-[#00754A] text-white flex items-center justify-center font-bold text-[11px]">
            {step === 'request_code' ? '1' : step === 'verify_and_reset' ? '2' : '✓'}
          </div>
          <span className="font-semibold text-[#1E3932]">
            {step === 'request_code' && 'Enter your email for reset code'}
            {step === 'verify_and_reset' && 'Enter 6-digit code & new password'}
            {step === 'success' && 'Password updated successfully!'}
          </span>
        </div>
        <span className="text-[11px] font-bold text-[#006241] bg-[#d4e9e2] px-2 py-0.5 rounded-full">
          Clerk Automated
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
          <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
          <div className="flex-1">{error}</div>
        </div>
      )}

      {/* STEP 1: REQUEST CODE */}
      {step === 'request_code' && (
        <form onSubmit={handleRequestCode} className="space-y-3.5">
          <p className="text-xs text-[#4b5563]">
            Enter your workplace login email. Clerk will instantly send an automated 6-digit verification code to your inbox.
          </p>

          <div>
            <label className="block text-xs font-bold text-[#374151] mb-1">
              Work / Login Email
            </label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@workplace.com"
                required
                className="w-full px-4 py-3 pl-10 rounded-2xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] focus:border-transparent min-h-[44px]"
              />
              <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b7280] pointer-events-none" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[#00754A] hover:bg-[#006241] text-white font-bold text-sm tracking-wide shadow-md shadow-[#00754A]/25 transition-all duration-150 active:scale-[0.98] min-h-[44px] flex items-center justify-center gap-2"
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
          <div className="bg-[#eaf4ef] p-3 rounded-2xl border border-[#c1e0d3] text-xs text-[#006241] flex items-center justify-between">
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
              className="cursor-pointer text-[11px] font-bold text-[#006241] hover:underline shrink-0 ml-2"
            >
              Change
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#374151] mb-1">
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
              className="w-full px-4 py-3 rounded-2xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-center font-mono text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#374151] mb-1">
              New Password (minimum 8 characters)
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
                className="w-full px-4 py-3 pr-11 rounded-2xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#111827] p-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#374151] mb-1">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                required
                className="w-full px-4 py-3 pr-11 rounded-2xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#111827] p-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="cursor-pointer w-full py-3.5 px-6 rounded-full bg-[#00754A] hover:bg-[#006241] text-white font-bold text-sm tracking-wide shadow-md shadow-[#00754A]/25 transition-all duration-150 active:scale-[0.98] min-h-[44px] flex items-center justify-center gap-2"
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
                resendCooldown > 0 ? 'text-[#9ca3af]' : 'text-[#00754A] hover:underline font-bold'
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
          <div className="w-14 h-14 rounded-full bg-[#d4e9e2] text-[#00754A] flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 size={32} />
          </div>
          <h4 className="text-base font-bold text-[#1E3932]">
            Password Reset Successful!
          </h4>
          <p className="text-xs text-[#4b5563] max-w-xs mx-auto">
            Your new password is now active. Launching your OrderHub workplace dashboard...
          </p>
        </div>
      )}

      {/* Switch to Emergency Master PIN option */}
      {step !== 'success' && (
        <div className="pt-3 border-t border-[#f0eee9] flex items-center justify-between text-xs text-[#6b7280]">
          <button
            type="button"
            onClick={onSwitchToMasterPin}
            className="cursor-pointer text-[#00754A] hover:underline font-bold flex items-center gap-1"
          >
            <KeyRound size={13} />
            <span>Use Emergency Master PIN instead</span>
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="cursor-pointer text-[#4b5563] hover:text-[#111827] font-semibold"
            >
              Cancel
            </button>
          )}
        </div>
      )}
    </div>
  );
}
