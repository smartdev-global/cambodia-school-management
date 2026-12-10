'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { resolveMediaUrl, t } from '@/lib/api';

export function AdPopupOverlay({ popups = [] }) {
  const { lang } = useLanguage();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const matchedPopup = useMemo(() => {
    if (!Array.isArray(popups) || popups.length === 0) return null;
    const normalizePath = (val) => {
      if (val === '*') return '*';
      return (val || '/').replace(/\/+$/, '') || '/';
    };
    const cleanPath = normalizePath(pathname || '/');
    return (
      popups.find((p) => normalizePath(p.targetSection) === cleanPath) ||
      popups.find((p) => p.targetSection === '*') ||
      null
    );
  }, [popups, pathname]);

  useEffect(() => {
    if (!matchedPopup) {
      setOpen(false);
      return;
    }
    if (matchedPopup.showOncePerSession !== false && typeof window !== 'undefined') {
      const seen = sessionStorage.getItem(`seen_popup_${matchedPopup._id}`);
      if (seen) {
        setOpen(false);
        return;
      }
    }
    const timer = setTimeout(() => setOpen(true), 450);
    return () => clearTimeout(timer);
  }, [matchedPopup]);

  const dismiss = () => {
    if (matchedPopup && typeof window !== 'undefined' && matchedPopup.showOncePerSession !== false) {
      sessionStorage.setItem(`seen_popup_${matchedPopup._id}`, '1');
    }
    setOpen(false);
  };

  if (!matchedPopup) return null;

  const ctaText = t(
    matchedPopup.ctaLabel,
    lang,
    lang === 'km' ? 'ចុចដើម្បីមើលព័ត៌មានលម្អិត' : 'Click to go to the details page'
  );
  const isExternal =
    matchedPopup.linkType === 'external' || /^https?:\/\//i.test(matchedPopup.jumpUrl || '');

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={dismiss}
          className="fixed inset-0 z-[90] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-white/20"
          >
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close ad pop-up"
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="bg-slate-100">
              <img
                src={resolveMediaUrl(matchedPopup.imageUrl)}
                alt={t(matchedPopup.title, lang, 'Promotional Announcement')}
                className="w-full max-h-[60vh] object-cover"
              />
            </div>

            <div className="p-4 bg-white">
              {isExternal ? (
                <a
                  href={matchedPopup.jumpUrl || '/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={dismiss}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-extrabold shadow-md transition"
                >
                  <span>{ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              ) : (
                <Link
                  href={matchedPopup.jumpUrl || '/'}
                  onClick={dismiss}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-extrabold shadow-md transition"
                >
                  <span>{ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
