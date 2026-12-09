'use client';

import { createContext, useContext, useState, useEffect } from 'react';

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

  const setLang = (nextLang) => {
    setLangState(nextLang);
    localStorage.setItem('school_lang', nextLang);
    document.cookie = `school_lang=${nextLang}; path=/; max-age=31536000`;
  };

  const toggleLang = () => setLang(lang === 'en' ? 'km' : 'en');

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
      <div className={lang === 'km' ? 'font-khmer' : ''}>{children}</div>
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
