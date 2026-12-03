import React, { useState, useEffect } from 'react';
import { X, Mail, Lock, User, Calendar, Globe, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  loginWithEmail,
  loginWithGoogle,
  registerWithEmail,
  resetPassword,
  isUsernameAvailable,
  normalizeUsername,
} from '../firebase/auth';
import { useEarnify } from '../context/EarnifyContext';
import { calculateAgeFromDOB } from '../utils/format';

export const AuthModal: React.FC = () => {
  const { authModalMode, closeAuthModal, openAuthModal, language, showToast } = useEarnify();
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameFree, setUsernameFree] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [country, setCountry] = useState('Bangladesh');
  const [referralCodeUsed, setReferralCodeUsed] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (authModalMode) {
      setMode(authModalMode);
      setError(null);
      setInfoMessage(null);
    }
  }, [authModalMode]);

  useEffect(() => {
    if (mode !== 'register' || username.trim().length < 3) {
      setUsernameFree(null);
      return;
    }
    const timer = setTimeout(async () => {
      const available = await isUsernameAvailable(username);
      setUsernameFree(available);
    }, 350);
    return () => clearTimeout(timer);
  }, [username, mode]);

  if (!authModalMode) return null;

  const age = dateOfBirth ? calculateAgeFromDOB(dateOfBirth) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
        showToast(
          language === 'bn' ? 'EARNIFY-এ স্বাগতম!' : 'Signed in to EARNIFY successfully.',
          'success'
        );
        closeAuthModal();
      } else if (mode === 'register') {
        await registerWithEmail({
          fullName,
          username,
          email,
          password,
          confirmPassword,
          dateOfBirth,
          country,
          acceptedTerms,
          referralCodeUsed,
          language,
        });
        showToast(
          language === 'bn'
            ? 'অ্যাকাউন্ট তৈরি হয়েছে। অনুগ্রহ করে ইমেইল ভেরিফাই করুন।'
            : 'EARNIFY account created. Check your inbox to verify your email.',
          'success'
        );
        closeAuthModal();
      } else {
        await resetPassword(email);
        setInfoMessage('Password reset instructions sent to your email address.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setBusy(true);
    try {
      await loginWithGoogle(language);
      showToast('Signed in with Google.', 'success');
      closeAuthModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="earnify-auth-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E7ECF3] dark:border-slate-800">
          <div>
            <h2
              id="earnify-auth-title"
              className="text-lg font-bold text-[#172033] dark:text-slate-100"
            >
              {mode === 'login'
                ? language === 'bn'
                  ? 'EARNIFY-এ সাইন ইন'
                  : 'Sign in to EARNIFY'
                : mode === 'register'
                  ? language === 'bn'
                    ? 'নতুন EARNIFY অ্যাকাউন্ট'
                    : 'Create your EARNIFY account'
                  : 'Reset password'}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Connect. Create. Work. Earn.
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-2 rounded-lg text-[#64748B] hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/20 text-xs text-[#DC2626]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/20 text-xs text-[#16A34A]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {mode !== 'reset' && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-[#172033] dark:text-slate-100 hover:bg-[#F5F7FB] dark:hover:bg-slate-700 transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center gap-3 text-xs text-[#64748B]">
                <div className="flex-1 h-px bg-[#E7ECF3] dark:bg-slate-800" />
                <span>or with email</span>
                <div className="flex-1 h-px bg-[#E7ECF3] dark:bg-slate-800" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#172033] dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Tasnim Rahman"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800 text-[#172033] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-[#172033] dark:text-slate-300">
                      Username
                    </label>
                    {usernameFree === true && (
                      <span className="text-xs font-medium text-[#16A34A]">Available</span>
                    )}
                    {usernameFree === false && (
                      <span className="text-xs font-medium text-[#DC2626]">Already taken</span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                    placeholder="tasnim_dhaka"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800 text-[#172033] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#172033] dark:text-slate-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800 text-[#172033] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs font-medium text-[#172033] dark:text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800 text-[#172033] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#172033] dark:text-slate-300 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800 text-[#172033] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#172033] dark:text-slate-300 mb-1">
                      Date of Birth
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                      <input
                        type="date"
                        required
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        className="w-full pl-9 pr-2 py-2 text-xs font-mono-num rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800 text-[#172033] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#172033] dark:text-slate-300 mb-1">
                      Country
                    </label>
                    <div className="relative">
                      <Globe className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                      <select
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full pl-9 pr-2 py-2 text-xs rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800 text-[#172033] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      >
                        <option value="Bangladesh">Bangladesh (BDT ৳)</option>
                        <option value="United States">United States</option>
                        <option value="United Kingdom">United Kingdom</option>
                        <option value="Singapore">Singapore</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>

                {age !== null && age < 18 && (
                  <p className="text-xs text-[#F59E0B] bg-[#F59E0B]/10 px-3 py-2 rounded-lg">
                    Accounts under <span className="font-mono-num">18</span> can use EARNIFY social features under youth safety policies, while paid tasks, business hub, and BDT withdrawals are restricted to adults aged <span className="font-mono-num">18+</span>.
                  </p>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#172033] dark:text-slate-300 mb-1">
                    Referral Code (Optional)
                  </label>
                  <input
                    type="text"
                    value={referralCodeUsed}
                    onChange={(e) => setReferralCodeUsed(e.target.value.toUpperCase())}
                    placeholder="e.g. ERN-DEMO123"
                    className="w-full px-3 py-2 text-xs font-mono-num rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800 text-[#172033] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#64748B] dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 rounded border-[#E7ECF3] text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  <span>
                    I accept EARNIFY&apos;s Terms of Service, Privacy Policy, Community Guidelines,
                    and Earnings Policy (real commercial activity only).
                  </span>
                </label>
              </>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {busy
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create EARNIFY Account'
                    : 'Send Reset Email'}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400 pt-2 border-t border-[#E7ECF3] dark:border-slate-800">
            {mode === 'login' ? (
              <>
                <button
                  type="button"
                  onClick={() => setMode('reset')}
                  className="hover:text-[#2563EB]"
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    openAuthModal('register');
                  }}
                  className="font-semibold text-[#2563EB] hover:underline"
                >
                  Create account
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  openAuthModal('login');
                }}
                className="font-semibold text-[#2563EB] hover:underline"
              >
                Already have an EARNIFY account? Sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
