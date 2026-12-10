import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Cloud, Lock } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { api, extractErrorMessage } from '../services/api';

export function AdminAuthScreen() {
  const { adminConfigured, databaseMode, login, activateCloudAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const resetToken = searchParams.get('resetToken') || '';

  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>(resetToken ? 'reset' : 'login');
  const [showActivate, setShowActivate] = useState(false);
  const [name, setName] = useState('Webz Administrator');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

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

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setBusy(true);
    try {
      await activateCloudAdmin(name.trim() || 'Webz Administrator', email.trim(), password);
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
              <Cloud className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>{databaseMode === 'mongodb' ? 'MongoDB Cloud' : 'Cloud Store'}</span>
            </span>
          </div>

          <p className="text-xs text-[#47765E] mb-6">
            {mode === 'forgot'
              ? 'Enter your cloud administrator email to receive a 15-minute password reset link.'
              : mode === 'reset'
                ? 'Enter your new cloud administrator password below.'
                : 'Sign in with your single cloud administrator account to manage services, pricing, blog posts, and enquiries.'}
          </p>

          {error && (
            <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 rounded-lg border border-emerald-300 bg-[#D9F3E3] px-3.5 py-2.5 text-xs text-[#143B28]">
              {info}
            </div>
          )}

          {mode === 'forgot' ? (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#143B28] mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="info@webzmedia.co.in"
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
                <label className="block text-xs font-semibold text-[#143B28] mb-1">New Password (8+ chars)</label>
                <input
                  type="password"
                  required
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
            </form>
          ) : showActivate && !adminConfigured ? (
            <form onSubmit={handleActivate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#143B28] mb-1">Admin Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#143B28] mb-1">Cloud Admin Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="info@webzmedia.co.in"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#143B28] mb-1">Password (8+ characters)</label>
                <input
                  type="password"
                  required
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
                onClick={() => {
                  setError('');
                  setShowActivate(false);
                }}
                className="w-full text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#143B28] mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="info@webzmedia.co.in"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#143B28]">Password</label>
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
                    onClick={() => {
                      setError('');
                      setShowActivate(true);
                    }}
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
