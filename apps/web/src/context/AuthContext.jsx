'use client';

import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { adminFetch, clearAdminFetchCache } from '@/lib/api';

const SESSION_DURATION_MS = 30 * 60 * 1000; // Hard 30-minute admin session
const LOGIN_AT_KEY = 'cms_login_at';

const AuthContext = createContext({
  user: null,
  loading: true,
  login: async () => {},
  logout: () => {},
  refreshUser: async () => {},
  hasPermission: () => false,
});

function readLoginAt() {
  try {
    const raw = localStorage.getItem(LOGIN_AT_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : 0;
  } catch {
    return 0;
  }
}

function writeLoginAt(ts = Date.now()) {
  try {
    localStorage.setItem(LOGIN_AT_KEY, String(ts));
  } catch {
    // ignore storage errors
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const loginAtRef = useRef(0);

  const performLogout = useCallback((redirectToLogin = false) => {
    adminFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    try {
      localStorage.removeItem('cms_access_token');
      localStorage.removeItem('cms_refresh_token');
      localStorage.removeItem(LOGIN_AT_KEY);
      localStorage.removeItem('cms_last_activity');
    } catch {
      // ignore
    }
    clearAdminFetchCache();
    loginAtRef.current = 0;
    setUser(null);
    if (
      redirectToLogin &&
      typeof window !== 'undefined' &&
      window.location.pathname.startsWith('/admin') &&
      window.location.pathname !== '/admin/login'
    ) {
      window.location.href = '/admin/login';
    }
  }, []);

  const loadMe = useCallback(async () => {
    const token = localStorage.getItem('cms_access_token');
    if (!token) {
      setLoading(false);
      return;
    }

    const storedLoginAt = readLoginAt();
    if (storedLoginAt > 0 && Date.now() - storedLoginAt >= SESSION_DURATION_MS) {
      performLogout(true);
      setLoading(false);
      return;
    }

    try {
      const res = await adminFetch('/auth/me');
      const startTs = storedLoginAt > 0 ? storedLoginAt : Date.now();
      loginAtRef.current = startTs;
      if (!storedLoginAt) writeLoginAt(startTs);
      setUser(res.data.user);
    } catch (err) {
      if (err?.status === 401) {
        performLogout(true);
      }
    } finally {
      setLoading(false);
    }
  }, [performLogout]);

  useEffect(() => {
    loadMe();
    const onExpired = () => {
      performLogout(true);
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [loadMe, performLogout]);

  // Silent hard 5-minute auto-logout from login time
  useEffect(() => {
    if (!user) return undefined;

    const stored = readLoginAt();
    const startTs = stored > 0 ? stored : Date.now();
    loginAtRef.current = startTs;
    if (!stored) writeLoginAt(startTs);

    const checkSession = () => {
      const currentStart = readLoginAt() || loginAtRef.current || Date.now();
      if (Date.now() - currentStart >= SESSION_DURATION_MS) {
        performLogout(true);
      }
    };

    const handleStorage = (e) => {
      if (e.key === 'cms_access_token' && !e.newValue) {
        clearAdminFetchCache();
        loginAtRef.current = 0;
        setUser(null);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkSession();
      }
    };

    checkSession();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', checkSession);
    document.addEventListener('visibilitychange', handleVisibility);

    const timer = setInterval(checkSession, 1000);

    return () => {
      clearInterval(timer);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', checkSession);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user, performLogout]);

  const login = useCallback(async (email, password) => {
    const res = await adminFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const now = Date.now();
    localStorage.setItem('cms_access_token', res.data.accessToken);
    localStorage.setItem('cms_refresh_token', res.data.refreshToken);
    loginAtRef.current = now;
    writeLoginAt(now);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(() => {
    performLogout(false);
  }, [performLogout]);

  const hasPermission = useCallback(
    (perm) => {
      if (!user) return false;
      if (user.role?.slug === 'super-admin') return true;
      return Array.isArray(user.permissions) && user.permissions.includes(perm);
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      logout,
      refreshUser: loadMe,
      hasPermission,
    }),
    [user, loading, login, logout, loadMe, hasPermission]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
