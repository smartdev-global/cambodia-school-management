'use client';

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { adminFetch, clearAdminFetchCache } from '@/lib/api';

const AuthContext = createContext({
  user: null,
  loading: true,
  login: async () => {},
  logout: () => {},
  refreshUser: async () => {},
  hasPermission: () => false,
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    const token = localStorage.getItem('cms_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await adminFetch('/auth/me');
      setUser(res.data.user);
    } catch (err) {
      if (err?.status === 401) {
        localStorage.removeItem('cms_access_token');
        localStorage.removeItem('cms_refresh_token');
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
    const onExpired = () => {
      clearAdminFetchCache();
      setUser(null);
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [loadMe]);

  const login = useCallback(async (email, password) => {
    const res = await adminFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('cms_access_token', res.data.accessToken);
    localStorage.setItem('cms_refresh_token', res.data.refreshToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(() => {
    adminFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('cms_access_token');
    localStorage.removeItem('cms_refresh_token');
    clearAdminFetchCache();
    setUser(null);
  }, []);

  const hasPermission = useCallback(
    (perm) => {
      if (!user) return false;
      if (user.role?.slug === 'super-admin') return true;
      return Array.isArray(user.permissions) && user.permissions.includes(perm);
    },
    [user]
  );

  const value = useMemo(
    () => ({ user, loading, login, logout, refreshUser: loadMe, hasPermission }),
    [user, loading, login, logout, loadMe, hasPermission]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
