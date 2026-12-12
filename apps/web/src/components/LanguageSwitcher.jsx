'use client';

import { useLanguage } from '@/context/LanguageContext';

export function FlagEn({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 60 60" className={`${className} rounded-full shrink-0 shadow-xs ring-1 ring-black/10`} aria-hidden="true">
      <clipPath id="flag-en-clip">
        <circle cx="30" cy="30" r="30" />
      </clipPath>
      <g clipPath="url(#flag-en-clip)">
        <rect width="60" height="60" fill="#012169" />
        <path d="M0,0 L60,60 M60,0 L0,60" stroke="#fff" strokeWidth="10" />
        <path d="M0,0 L60,60 M60,0 L0,60" stroke="#C8102E" strokeWidth="6" />
        <path d="M30,0 V60 M0,30 H60" stroke="#fff" strokeWidth="16" />
        <path d="M30,0 V60 M0,30 H60" stroke="#C8102E" strokeWidth="10" />
      </g>
    </svg>
  );
}

export function FlagKm({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 60 60" className={`${className} rounded-full shrink-0 shadow-xs ring-1 ring-black/10`} aria-hidden="true">
      <clipPath id="flag-km-clip">
        <circle cx="30" cy="30" r="30" />
      </clipPath>
      <g clipPath="url(#flag-km-clip)">
        <rect width="60" height="15" y="0" fill="#032EA1" />
        <rect width="60" height="30" y="15" fill="#E00025" />
        <rect width="60" height="15" y="45" fill="#032EA1" />
        {/* Angkor Wat simplified silhouette */}
        <path
          d="M17,40 H43 V36 H40 V31 H37 V26 H34 V31 H32 V21 H28 V31 H26 V26 H23 V31 H20 V36 H17 Z"
          fill="#FFFFFF"
        />
      </g>
    </svg>
  );
}

export function LanguageSwitcher({ variant = 'light', compact = false, className = '' }) {
  const { lang, setLang } = useLanguage();
  const isDark = variant === 'dark';

  return (
    <div
      role="group"
      aria-label="Language Switcher"
      className={`inline-flex items-center gap-0.5 rounded-full p-0.5 border transition ${className} ${
        isDark
          ? 'bg-white/10 border-white/20 backdrop-blur-sm'
          : 'bg-slate-100/90 border-slate-200 shadow-inner'
      }`}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${className ? 'h-full' : ''} ${
          lang === 'en'
            ? isDark
              ? 'bg-[#facc15] text-[#0a2558] shadow-sm'
              : 'bg-white text-[#0a2558] shadow-sm ring-1 ring-slate-200/80'
            : isDark
              ? 'text-slate-200 hover:text-white hover:bg-white/10'
              : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <FlagEn className="w-3.5 h-3.5" />
        <span>{compact ? 'EN' : 'English'}</span>
      </button>

      <button
        type="button"
        onClick={() => setLang('km')}
        aria-pressed={lang === 'km'}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold font-khmer transition-all cursor-pointer ${className ? 'h-full' : ''} ${
          lang === 'km'
            ? isDark
              ? 'bg-[#facc15] text-[#0a2558] shadow-sm'
              : 'bg-white text-[#0a2558] shadow-sm ring-1 ring-slate-200/80'
            : isDark
              ? 'text-slate-200 hover:text-white hover:bg-white/10'
              : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <FlagKm className="w-3.5 h-3.5" />
        <span>ខ្មែរ</span>
      </button>
    </div>
  );
}
