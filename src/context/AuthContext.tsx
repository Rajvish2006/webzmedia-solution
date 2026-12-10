import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setApiAuthToken } from '../services/api';
import { AdminUser } from '../types';

interface AuthContextValue {
  admin: AdminUser | null;
  token: string | null;
  needsSetup: boolean;
  checking: boolean;
  login: (email: string, password: string) => Promise<void>;
  setupFirstAdmin: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateLocalAdmin: (user: AdminUser) => void;
  refreshStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checking, setChecking] = useState(true);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await api.getAuthStatus();
      setNeedsSetup(status.needsSetup);
    } catch {
      setNeedsSetup(false);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  const applySession = (nextToken: string, nextAdmin: AdminUser) => {
    setApiAuthToken(nextToken);
    setToken(nextToken);
    setAdmin(nextAdmin);
    setNeedsSetup(false);
  };

  const login = async (email: string, password: string) => {
    const res = await api.loginAdmin({ email, password });
    applySession(res.token, res.admin);
  };

  const setupFirstAdmin = async (name: string, email: string, password: string) => {
    const res = await api.setupAdmin({ name, email, password });
    applySession(res.token, res.admin);
  };

  const logout = async () => {
    try {
      await api.logoutAdmin();
    } catch {
      // Ignore logout network error
    }
    setApiAuthToken(null);
    setToken(null);
    setAdmin(null);
  };

  const updateLocalAdmin = (user: AdminUser) => {
    setAdmin(user);
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        token,
        needsSetup,
        checking,
        login,
        setupFirstAdmin,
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
