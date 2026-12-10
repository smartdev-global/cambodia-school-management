'use client';

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
});

export function LanguageProvider({ children, initialLang = 'en' }) {
  const [lang, setLangState] = useState(initialLang);

  useEffect(() => {
    const saved = localStorage.getItem('school_lang');
    if ((saved === 'km' || saved === 'en') && saved !== lang) {
      setLangState(saved);
    }
  }, []);

  const setLang = useCallback((nextLang) => {
    setLangState(nextLang);
    localStorage.setItem('school_lang', nextLang);
    document.cookie = `school_lang=${nextLang}; path=/; max-age=31536000`;
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next = prev === 'en' ? 'km' : 'en';
      localStorage.setItem('school_lang', next);
      document.cookie = `school_lang=${next}; path=/; max-age=31536000`;
      return next;
    });
  }, []);

  const value = useMemo(() => ({ lang, setLang, toggleLang }), [lang, setLang, toggleLang]);

  return (
    <LanguageContext.Provider value={value}>
      <div className={lang === 'km' ? 'font-khmer' : ''}>{children}</div>
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
