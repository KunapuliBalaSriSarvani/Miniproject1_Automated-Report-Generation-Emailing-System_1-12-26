import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '@/lib/api';
import type { Organization, UserProfile } from '@/types';

interface AuthContextValue {
  user: UserProfile | null;
  organization: Organization | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    full_name: string;
    email: string;
    password: string;
    organization_name: string;
    industry: string;
  }) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await api.get<{ user: UserProfile; organization: Organization }>('/api/auth/me');
      setUser(data.user);
      setOrganization(data.organization);
    } catch {
      setStoredToken(null);
      setUser(null);
      setOrganization(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshMe();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post<{ access_token: string; user: UserProfile; organization: Organization }>(
      '/api/auth/login',
      { email, password },
    );
    setStoredToken(res.access_token);
    setUser(res.user);
    setOrganization(res.organization);
  };

  const register = async (payload: {
    full_name: string;
    email: string;
    password: string;
    organization_name: string;
    industry: string;
  }) => {
    const res = await api.post<{ access_token: string; user: UserProfile; organization: Organization }>(
      '/api/auth/register',
      payload,
    );
    setStoredToken(res.access_token);
    setUser(res.user);
    setOrganization(res.organization);
  };

  const demoLogin = async () => {
    const res = await api.post<{ access_token: string; user: UserProfile; organization: Organization }>(
      '/api/auth/demo',
    );
    setStoredToken(res.access_token);
    setUser(res.user);
    setOrganization(res.organization);
  };

  const logout = () => {
    api.clearCache();
    setStoredToken(null);
    setUser(null);
    setOrganization(null);
  };

  return (
    <AuthContext.Provider value={{ user, organization, loading, login, register, demoLogin, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
