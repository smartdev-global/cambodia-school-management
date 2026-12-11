'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { adminFetch } from '@/lib/api';

const DEFAULT_ADMIN_THEME = {
  name: 'Default Blue',
  slug: 'default-blue',
  primaryColor: '#2563EB',
  accentColor: '#3B82F6',
  mode: 'light',
  cornerRadius: '8px',
  fontFamily: 'Plus Jakarta Sans',
  contrastPreset: 'aa',
  borderOpacity: 100,
};

const STORAGE_KEY = 'admin_active_theme';

const AdminThemeContext = createContext({
  activeTheme: DEFAULT_ADMIN_THEME,
  refreshAdminTheme: async () => {},
  applyAdminThemeLocal: () => {},
});

export function AdminThemeProvider({ children }) {
  const pathname = usePathname();
  const [activeTheme, setActiveTheme] = useState(DEFAULT_ADMIN_THEME);

  useEffect(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.primaryColor) setActiveTheme({ ...DEFAULT_ADMIN_THEME, ...parsed });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const refreshAdminTheme = useCallback(async () => {
    if (!pathname?.startsWith('/admin') || pathname === '/admin/login') return;
    try {
      const res = await adminFetch('/admin/themes/active');
      if (res?.data?.primaryColor) {
        const next = { ...DEFAULT_ADMIN_THEME, ...res.data };
        setActiveTheme(next);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
    } catch {
      // ignore if unauthenticated
    }
  }, [pathname]);

  useEffect(() => {
    refreshAdminTheme();
  }, [refreshAdminTheme]);

  const applyAdminThemeLocal = useCallback((theme) => {
    if (!theme) return;
    const next = { ...DEFAULT_ADMIN_THEME, ...theme };
    setActiveTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo(
    () => ({ activeTheme, refreshAdminTheme, applyAdminThemeLocal }),
    [activeTheme, refreshAdminTheme, applyAdminThemeLocal]
  );

  return <AdminThemeContext.Provider value={value}>{children}</AdminThemeContext.Provider>;
}

export function useAdminTheme() {
  return useContext(AdminThemeContext);
}
