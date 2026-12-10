import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { api, extractErrorMessage } from '../services/api';

export function AdminAuthScreen() {
  const { needsSetup, login, setupFirstAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const resetToken = searchParams.get('resetToken') || '';

  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>(resetToken ? 'reset' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await setupFirstAdmin(name.trim() || 'Administrator', email.trim(), password);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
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
    if (password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.resetPassword({ token: resetToken, newPassword: password });
      setInfo(res.message);
      setSearchParams({});
      setMode('login');
      setPassword('');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2FBF5] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B291C] hover:text-[#16A34A]">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </Link>
          <BrandLogo variant="dark" />
        </div>

        <div className="rounded-xl border border-emerald-200 bg-[#E7F6EC] p-7 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 rounded-lg bg-[#DCFCE7] border border-emerald-300 flex items-center justify-center text-[#16A34A]">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#0B291C]">
                {needsSetup
                  ? 'Initial Admin Setup'
                  : mode === 'forgot'
                    ? 'Forgot Password'
                    : mode === 'reset'
                      ? 'Set New Password'
                      : 'Admin Dashboard Sign In'}
              </h1>
            </div>
          </div>

          <p className="text-xs text-[#3E6B53] mb-6">
            {needsSetup
              ? 'Create the primary administrator account for Webz Media Solution. This one-time setup locks automatically once claimed.'
              : mode === 'forgot'
                ? 'Enter your admin email to receive a 15-minute password reset link.'
                : mode === 'reset'
                  ? 'Enter your new administrator password below.'
                  : 'Sign in with your administrator credentials to manage services, pricing, blog posts, and enquiries.'}
          </p>

          {error && (
            <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 rounded-lg border border-emerald-300 bg-[#DCFCE7] px-3.5 py-2.5 text-xs text-[#0B291C]">
              {info}
            </div>
          )}

          {needsSetup ? (
            <form onSubmit={handleSetup} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B291C] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Agency Administrator"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B291C] mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="info@webzmedia.co.in"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B291C] mb-1">Password (8+ characters)</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B291C] mb-1">Confirm Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors cursor-pointer"
              >
                {busy ? 'Creating Admin...' : 'Claim Admin Account'}
              </button>
            </form>
          ) : mode === 'forgot' ? (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B291C] mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="info@webzmedia.co.in"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418] focus:border-[#16A34A] focus:outline-none"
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
                  setError('');
                  setMode('login');
                }}
                className="w-full text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
              >
                Return to Sign In
              </button>
            </form>
          ) : mode === 'reset' ? (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B291C] mb-1">New Password (8+ chars)</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors cursor-pointer"
              >
                {busy ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B291C] mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="info@webzmedia.co.in"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#0B291C]">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setMode('forgot');
                    }}
                    className="text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F2FBF5] text-[#0B2418] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#0B291C] hover:bg-[#16A34A] rounded-lg transition-colors cursor-pointer"
              >
                {busy ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
