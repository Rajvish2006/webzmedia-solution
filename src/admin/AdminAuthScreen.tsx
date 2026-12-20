import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { api, extractErrorMessage } from '../services/api';

export function AdminAuthScreen() {
  const { adminConfigured, sessionNotice, login, activateCloudAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryResetToken = searchParams.get('resetToken') || '';

  const [resetToken, setResetToken] = useState(queryResetToken);
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>(queryResetToken ? 'reset' : 'login');
  const [showActivate, setShowActivate] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Capture reset token into state and scrub it from browser URL/history immediately
  useEffect(() => {
    if (queryResetToken) {
      setResetToken(queryResetToken);
      setMode('reset');
      setPassword('');
      setError('');
      setSearchParams({}, { replace: true });
    }
  }, [queryResetToken, setSearchParams]);

  const switchMode = (nextMode: 'login' | 'forgot' | 'reset', nextActivate = false) => {
    setMode(nextMode);
    setShowActivate(nextActivate);
    setPassword('');
    setError('');
    setInfo('');
    if (nextMode === 'login' && !nextActivate) {
      setName('');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await login(email.trim(), password);
      setEmail('');
      setPassword('');
    } catch (err) {
      setPassword('');
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (password.trim().length < 8) {
      setError('Password must be at least 8 non-space characters long.');
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError('Password must be 72 bytes or fewer.');
      return;
    }
    setBusy(true);
    try {
      await activateCloudAdmin(name.trim() || 'Administrator', email.trim(), password);
      setName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setPassword('');
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const res = await api.forgotPassword(email.trim());
      setEmail('');
      setInfo(res.message);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!resetToken) {
      setError('Reset link is missing or expired. Please request a new password reset.');
      return;
    }
    if (password.trim().length < 8) {
      setError('New password must be at least 8 non-space characters.');
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError('New password must be 72 bytes or fewer.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.resetPassword({ token: resetToken, newPassword: password });
      setResetToken('');
      setPassword('');
      setEmail('');
      setMode('login');
      setInfo(res.message);
    } catch (err) {
      setPassword('');
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6FCF8] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143B28] hover:text-[#16A34A]">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </Link>
          <BrandLogo variant="dark" />
        </div>

        <div className="rounded-xl border border-emerald-200 bg-[#EBF8F0] p-7 sm:p-8 shadow-xs">
          <div className="flex items-center justify-between gap-2.5 mb-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#D9F3E3] border border-emerald-300 flex items-center justify-center text-[#16A34A]">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-[#143B28]">
                  {mode === 'forgot'
                    ? 'Forgot Password'
                    : mode === 'reset'
                      ? 'Set New Password'
                      : 'Admin Sign In'}
                </h1>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2F5E46]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Protected</span>
            </span>
          </div>

          <p className="text-xs text-[#47765E] mb-6">
            {mode === 'forgot'
              ? 'Enter your administrator email to receive a 15-minute password reset link.'
              : mode === 'reset'
                ? 'Enter your new administrator password below.'
                : 'Sign in with your administrator account to manage services, pricing, blog posts, and enquiries.'}
          </p>

          {(error || (!info && sessionNotice)) && (
            <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error || sessionNotice}
            </div>
          )}
          {info && (
            <div className="mb-4 rounded-lg border border-emerald-300 bg-[#D9F3E3] px-3.5 py-2.5 text-xs text-[#143B28]">
              {info}
            </div>
          )}

          {mode === 'forgot' ? (
            <form onSubmit={handleForgot} autoComplete="off" className="space-y-4">
              <div>
                <label htmlFor="admin-forgot-email" className="block text-xs font-semibold text-[#143B28] mb-1">
                  Admin Email
                </label>
                <input
                  id="admin-forgot-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@yourdomain.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors cursor-pointer"
              >
                {busy ? 'Sending Link...' : 'Send Reset Link'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('');
                  switchMode('login');
                }}
                className="w-full text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
              >
                Return to Sign In
              </button>
            </form>
          ) : mode === 'reset' ? (
            <form onSubmit={handleReset} autoComplete="off" className="space-y-4">
              <div>
                <label htmlFor="admin-reset-password" className="block text-xs font-semibold text-[#143B28] mb-1">
                  New Password (8–72 chars)
                </label>
                <input
                  id="admin-reset-password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors cursor-pointer"
              >
                {busy ? 'Updating...' : 'Reset Password'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setResetToken('');
                  switchMode('login');
                }}
                className="w-full text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
              >
                Return to Sign In
              </button>
            </form>
          ) : showActivate && !adminConfigured ? (
            <form onSubmit={handleActivate} autoComplete="off" className="space-y-4">
              <div>
                <label htmlFor="admin-activate-name" className="block text-xs font-semibold text-[#143B28] mb-1">
                  Admin Name
                </label>
                <input
                  id="admin-activate-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Administrator Name"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="admin-activate-email" className="block text-xs font-semibold text-[#143B28] mb-1">
                  Cloud Admin Email
                </label>
                <input
                  id="admin-activate-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@yourdomain.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="admin-activate-password" className="block text-xs font-semibold text-[#143B28] mb-1">
                  Password (8–72 characters)
                </label>
                <input
                  id="admin-activate-password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors cursor-pointer"
              >
                {busy ? 'Saving to Cloud...' : 'Save & Sign In'}
              </button>
              <button
                type="button"
                onClick={() => switchMode('login', false)}
                className="w-full text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="admin-login-email" className="block text-xs font-semibold text-[#143B28] mb-1">
                    Email Address
                  </label>
                  <input
                    id="admin-login-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="admin-login-password" className="block text-xs font-semibold text-[#143B28]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    id="admin-login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#15593D] hover:bg-[#16A34A] rounded-lg transition-colors cursor-pointer"
                >
                  {busy ? 'Signing In...' : 'Sign In'}
                </button>
              </form>

              {!adminConfigured && (
                <div className="pt-3 border-t border-emerald-200 text-center">
                  <button
                    type="button"
                    onClick={() => switchMode('login', true)}
                    className="text-xs font-medium text-[#15803D] hover:underline cursor-pointer"
                  >
                    First-time cloud admin? Set credentials in MongoDB
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
