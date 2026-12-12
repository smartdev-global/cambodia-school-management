'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { resolveMediaUrl, t } from '@/lib/api';

export function AdPopupOverlay({ popups = [] }) {
  const { lang } = useLanguage();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const matchedPopups = useMemo(() => {
    if (!Array.isArray(popups) || popups.length === 0) return [];
    const normalizePath = (val) => {
      if (val === '*') return '*';
      return (val || '/').replace(/\/+$/, '') || '/';
    };
    const cleanPath = normalizePath(pathname || '/');
    return popups
      .filter((p) => p && p.isActive !== false && p.imageUrl)
      .filter((p) => {
        const target = normalizePath(p.targetSection);
        return target === cleanPath || target === '*';
      })
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [popups, pathname]);

  const [visiblePopups, setVisiblePopups] = useState([]);

  useEffect(() => {
    if (matchedPopups.length === 0) {
      setVisiblePopups([]);
      setOpen(false);
      return;
    }
    const unseen = matchedPopups.filter((p) => {
      if (p.showOncePerSession === false || typeof window === 'undefined') return true;
      return !sessionStorage.getItem(`seen_popup_${p._id}`);
    });
    if (unseen.length === 0) {
      setVisiblePopups([]);
      setOpen(false);
      return;
    }
    setVisiblePopups(unseen);
    setActiveIndex(0);
    const timer = setTimeout(() => setOpen(true), 450);
    return () => clearTimeout(timer);
  }, [matchedPopups]);

  useEffect(() => {
    if (!open || paused || visiblePopups.length <= 1) return;
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % visiblePopups.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [open, paused, visiblePopups.length]);

  const dismiss = () => {
    if (typeof window !== 'undefined') {
      visiblePopups.forEach((p) => {
        if (p.showOncePerSession !== false) {
          sessionStorage.setItem(`seen_popup_${p._id}`, '1');
        }
      });
    }
    setOpen(false);
  };

  if (visiblePopups.length === 0) return null;

  const safeIndex = activeIndex % visiblePopups.length;
  const current = visiblePopups[safeIndex];
  const hasMultiple = visiblePopups.length > 1;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + visiblePopups.length) % visiblePopups.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % visiblePopups.length);

  const ctaText = t(
    current.ctaLabel,
    lang,
    lang === 'km' ? 'ចុចដើម្បីមើលព័ត៌មានលម្អិត' : 'Click to go to the details page'
  );
  const isExternal = current.linkType === 'external' || /^https?:\/\//i.test(current.jumpUrl || '');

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
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="relative w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-white/20"
          >
            {hasMultiple && (
              <span className="absolute top-3 left-3 z-10 px-2.5 py-0.5 rounded-full bg-black/60 text-white text-[11px] font-bold">
                {safeIndex + 1} / {visiblePopups.length}
              </span>
            )}

            <button
              type="button"
              onClick={dismiss}
              aria-label="Close ad pop-up"
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative bg-slate-100 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.img
                  key={current._id}
                  src={resolveMediaUrl(current.imageUrl)}
                  alt={t(current.title, lang, 'Promotional Announcement')}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.28 }}
                  className="w-full max-h-[60vh] object-cover"
                />
              </AnimatePresence>

              {hasMultiple && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous ad"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next ad"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            <div className="p-4 bg-white space-y-3">
              {hasMultiple && (
                <div className="flex items-center justify-center gap-1.5">
                  {visiblePopups.map((p, idx) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === safeIndex ? 'w-6 bg-rose-600' : 'w-2 bg-slate-300 hover:bg-slate-400'
                      }`}
                    />
                  ))}
                </div>
              )}

              {isExternal ? (
                <a
                  href={current.jumpUrl || '/'}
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
                  href={current.jumpUrl || '/'}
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
