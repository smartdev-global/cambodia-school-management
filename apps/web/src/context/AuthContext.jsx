'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { adminFetch } from '@/lib/api';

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
    } catch {
      localStorage.removeItem('cms_access_token');
      localStorage.removeItem('cms_refresh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const login = async (email, password) => {
    const res = await adminFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('cms_access_token', res.data.accessToken);
    localStorage.setItem('cms_refresh_token', res.data.refreshToken);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('cms_access_token');
    localStorage.removeItem('cms_refresh_token');
    setUser(null);
  };

  const hasPermission = (perm) => {
    if (!user) return false;
    if (user.role?.slug === 'super-admin') return true;
    return Array.isArray(user.permissions) && user.permissions.includes(perm);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser: loadMe, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
