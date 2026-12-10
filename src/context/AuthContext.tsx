import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setApiAuthToken } from '../services/api';
import { AdminUser } from '../types';

interface AuthContextValue {
  admin: AdminUser | null;
  token: string | null;
  adminConfigured: boolean;
  cloudAdminExists: boolean;
  databaseMode: 'mongodb' | 'local-store';
  checking: boolean;
  login: (email: string, password: string) => Promise<void>;
  activateCloudAdmin: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateLocalAdmin: (user: AdminUser) => void;
  refreshStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [cloudAdminExists, setCloudAdminExists] = useState(true);
  const [databaseMode, setDatabaseMode] = useState<'mongodb' | 'local-store'>('mongodb');
  const [checking, setChecking] = useState(true);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await api.getAuthStatus();
      setAdminConfigured(status.adminConfigured);
      setCloudAdminExists(status.cloudAdminExists);
      setDatabaseMode(status.databaseMode);
    } catch {
      setAdminConfigured(true);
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
    setAdminConfigured(true);
    setCloudAdminExists(true);
  };

  const login = async (email: string, password: string) => {
    const res = await api.loginAdmin({ email, password });
    applySession(res.token, res.admin);
  };

  const activateCloudAdmin = async (name: string, email: string, password: string) => {
    const res = await api.activateCloudAdmin({ name, email, password });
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
        adminConfigured,
        cloudAdminExists,
        databaseMode,
        checking,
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
