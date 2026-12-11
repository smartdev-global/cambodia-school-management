'use client';

import { LanguageProvider } from '@/context/LanguageContext';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { AdminThemeProvider } from '@/context/AdminThemeContext';

export function Providers({ children, initialLang = 'en' }) {
  return (
    <LanguageProvider initialLang={initialLang}>
      <AuthProvider>
        <AdminThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </AdminThemeProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
