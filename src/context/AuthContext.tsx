import { useQueryClient } from '@tanstack/react-query';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { registerUnauthorizedHandler, setAccessToken } from '../api/client.ts';
import { authApi } from '../api/endpoints.ts';
import type { User } from '../types/index.ts';
import { useToast } from './ToastContext.tsx';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAdminConfigured: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  setupAdmin: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdminConfigured, setIsAdminConfigured] = useState(true);

  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const [sessionRes, bootstrapRes] = await Promise.all([
          authApi.getSession(),
          authApi.getBootstrapStatus(),
        ]);
        if (!active) return;
        setAccessToken(sessionRes.token);
        setUser(sessionRes.user);
        setIsAdminConfigured(bootstrapRes.adminConfigured);
      } catch {
        if (!active) return;
        setAccessToken(null);
        setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setAccessToken(null);
      setUser(null);
      queryClient.clear();
      showToast('Your session expired. Please log in again.', 'error');
      const next = encodeURIComponent(location.pathname + location.search);
      navigate(`/login?next=${next}`, { replace: true });
    });
  }, [location.pathname, location.search, navigate, queryClient, showToast]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    setAccessToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await authApi.register({ name, email, password });
    setAccessToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const setupAdmin = useCallback(async (name: string, email: string, password: string) => {
    const res = await authApi.setupAdmin({ name, email, password });
    setAccessToken(res.token);
    setUser(res.user);
    setIsAdminConfigured(true);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
      queryClient.clear();
      navigate('/login', { replace: true });
    }
  }, [navigate, queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAdminConfigured,
        login,
        register,
        setupAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
