import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  api,
  setApiAuthToken,
  setOnUnauthorizedHandler,
} from '../services/api';
import { AdminUser } from '../types';

interface AuthContextValue {
  admin: AdminUser | null;
  token: string | null;
  adminConfigured: boolean;
  cloudAdminExists: boolean;
  checking: boolean;
  sessionNotice: string;
  login: (email: string, password: string) => Promise<void>;
  activateCloudAdmin: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateLocalAdmin: (user: AdminUser, nextToken?: string) => void;
  refreshStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const AUTH_BROADCAST_CHANNEL = 'webz_admin_auth';
const IDLE_TIMEOUT_MS = 30 * 60 * 1000;

function isAuthorizedAdminRole(role?: string): boolean {
  return role === 'admin' || role === 'super_admin';
}

function parseJwtExpiryMs(jwtToken: string | null): number | null {
  if (!jwtToken) return null;
  const parts = jwtToken.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(base64)) as { exp?: number };
    return typeof decoded.exp === 'number' ? decoded.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [cloudAdminExists, setCloudAdminExists] = useState(true);
  const [checking, setChecking] = useState(true);
  const [sessionNotice, setSessionNotice] = useState('');
  const channelRef = useRef<BroadcastChannel | null>(null);

  const clearClientSession = useCallback((notice = '') => {
    setApiAuthToken(null);
    setToken(null);
    setAdmin(null);
    setSessionNotice(notice);
  }, []);

  useEffect(() => {
    setOnUnauthorizedHandler(() => {
      clearClientSession('Your admin session expired. Please sign in again.');
    });
    return () => setOnUnauthorizedHandler(null);
  }, [clearClientSession]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
      return;
    }
    const channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL);
    channelRef.current = channel;
    channel.onmessage = (event) => {
      if (event.data?.type === 'LOGOUT') {
        clearClientSession(event.data?.notice || '');
      }
    };
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [clearClientSession]);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await api.getAuthStatus();
      setAdminConfigured(status.adminConfigured);
      setCloudAdminExists(status.cloudAdminExists);

      if (!status.adminConfigured) {
        clearClientSession('');
        return;
      }

      try {
        const me = await api.getMe();
        if (isAuthorizedAdminRole(me.admin?.role)) {
          setAdmin(me.admin);
        } else {
          clearClientSession('');
        }
      } catch {
        clearClientSession('');
      }
    } catch {
      setAdminConfigured(true);
    } finally {
      setChecking(false);
    }
  }, [clearClientSession]);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  const applySession = (nextToken: string, nextAdmin: AdminUser) => {
    if (!isAuthorizedAdminRole(nextAdmin.role)) {
      clearClientSession('Administrator access required.');
      throw new Error('Administrator access required.');
    }
    setApiAuthToken(nextToken);
    setToken(nextToken);
    setAdmin(nextAdmin);
    setAdminConfigured(true);
    setCloudAdminExists(true);
    setSessionNotice('');
  };

  const login = async (email: string, password: string) => {
    const res = await api.loginAdmin({ email, password });
    applySession(res.token, res.admin);
  };

  const activateCloudAdmin = async (name: string, email: string, password: string) => {
    const res = await api.activateCloudAdmin({ name, email, password });
    applySession(res.token, res.admin);
  };

  const performSignOut = useCallback(
    async (notice = '') => {
      clearClientSession(notice);
      channelRef.current?.postMessage({ type: 'LOGOUT', notice });
      try {
        await api.logoutAdmin();
      } catch {
        // Session already cleared locally
      }
    },
    [clearClientSession]
  );

  const logout = useCallback(async () => {
    await performSignOut('');
  }, [performSignOut]);

  // Enforce JWT exp timer in the browser when in-memory token is present
  useEffect(() => {
    if (!admin || !token) return;
    const expMs = parseJwtExpiryMs(token);
    if (!expMs) return;
    const remainingMs = expMs - Date.now();
    if (remainingMs <= 0) {
      performSignOut('Your admin session expired. Please sign in again.');
      return;
    }
    const timer = window.setTimeout(() => {
      performSignOut('Your admin session expired. Please sign in again.');
    }, remainingMs);
    return () => window.clearTimeout(timer);
  }, [admin, token, performSignOut]);

  // Auto-sign-out after 30 minutes of inactivity while signed in
  useEffect(() => {
    if (!admin) return;
    let idleTimer: number;
    const resetIdleTimer = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        performSignOut('Signed out due to 30 minutes of inactivity.');
      }, IDLE_TIMEOUT_MS);
    };

    const activityEvents: (keyof WindowEventMap)[] = [
      'mousemove',
      'keydown',
      'click',
      'scroll',
      'touchstart',
    ];
    resetIdleTimer();
    activityEvents.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }));

    return () => {
      window.clearTimeout(idleTimer);
      activityEvents.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
    };
  }, [admin, performSignOut]);

  // Re-verify session when an admin tab returns to the foreground
  useEffect(() => {
    if (!admin) return;
    const handleVisibility = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const me = await api.getMe();
        if (!isAuthorizedAdminRole(me.admin?.role)) {
          clearClientSession('Your admin session is no longer valid.');
        } else {
          setAdmin(me.admin);
        }
      } catch {
        clearClientSession('Your admin session expired. Please sign in again.');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [admin, clearClientSession]);

  const updateLocalAdmin = (user: AdminUser, nextToken?: string) => {
    if (nextToken) {
      setApiAuthToken(nextToken);
      setToken(nextToken);
    }
    setAdmin(user);
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        token,
        adminConfigured,
        cloudAdminExists,
        checking,
        sessionNotice,
        login,
        activateCloudAdmin,
        logout,
        updateLocalAdmin,
        refreshStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
