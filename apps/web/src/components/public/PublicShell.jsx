'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Reveal } from './Motion';
import {
  Menu,
  X,
  ChevronDown,
  Phone,
  Mail,
  MapPin,
  Clock,
  Lock,
  ArrowRight,
  ArrowUp,
  GraduationCap,
  Send,
  SquarePen,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { t, resolveMediaUrl } from '@/lib/api';

export function PublicHeader({ settings, menus = [] }) {
  const { lang, setLang } = useLanguage();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 border-b ${
        scrolled
          ? 'bg-white/95 backdrop-blur-lg border-slate-200 shadow-[0_8px_30px_rgba(30,19,72,0.08)]'
          : 'bg-white/90 backdrop-blur-md border-slate-200/80 shadow-[0_1px_12px_rgba(15,41,66,0.05)]'
      }`}
    >
      {/* Top Utility Bar */}
      <div className="bg-[#0a2558] text-slate-200 text-xs">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4">
            {settings?.phone && (
              <a href={`tel:${settings.phone}`} className="inline-flex items-center gap-1.5 hover:text-white transition">
                <Phone className="w-3.5 h-3.5 text-[#facc15]" />
                <span>{settings.phone}</span>
              </a>
            )}
            {settings?.email && (
              <a href={`mailto:${settings.email}`} className="hidden sm:inline-flex items-center gap-1.5 hover:text-white transition">
                <Mail className="w-3.5 h-3.5 text-[#facc15]" />
                <span>{settings.email}</span>
              </a>
            )}
            {settings?.workingHours && (
              <span className="hidden lg:inline-flex items-center gap-1.5 text-slate-300">
                <Clock className="w-3.5 h-3.5 text-[#facc15]" /> {t(settings.workingHours, lang)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Segmented Language Switcher */}
            <div className="inline-flex items-center rounded-full bg-white/10 p-0.5 border border-white/15">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${
                  lang === 'en' ? 'bg-[#facc15] text-[#0a2558]' : 'text-slate-200 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('km')}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold font-khmer transition ${
                  lang === 'km' ? 'bg-[#facc15] text-[#0a2558]' : 'text-slate-200 hover:text-white'
                }`}
              >
                ខ្មែរ
              </button>
            </div>

            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[#facc15] font-semibold transition"
            >
              <Lock className="w-3 h-3" /> {lang === 'km' ? 'ផ្ទាំងគ្រប់គ្រង' : 'Admin Portal'}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="max-w-7xl mx-auto px-4 h-18 py-2.5 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 min-w-0 group">
          <img
            src={resolveMediaUrl(settings?.logoUrl || '/images/school-logo.jpg')}
            alt={t(settings?.schoolName, lang, 'SmartEdu International School')}
            className="w-11 h-11 rounded-xl object-cover border-2 border-[#1d6ef5]/30 group-hover:border-[#1d6ef5] group-hover:scale-105 shadow-sm shrink-0 transition-all duration-300"
          />
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-extrabold text-[#0a2558] truncate tracking-tight">
              {t(settings?.schoolName, lang, 'SmartEdu International School')}
            </div>
            <div className="text-[11px] text-[#1d6ef5] font-semibold truncate">
              {t(settings?.tagline, lang, 'Inspiring Excellence, Building Future Leaders')}
            </div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-0.5">
          {menus.map((item) => {
            const hasChildren = Array.isArray(item.children) && item.children.length > 0;
            const isActive = pathname === item.resolvedUrl || item.children?.some((c) => pathname === c.resolvedUrl);
            return (
              <div key={item._id} className="relative group">
                <Link
                  href={item.resolvedUrl || '/'}
                  target={item.openInNewTab ? '_blank' : undefined}
                  rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                  className={`relative inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-[13px] font-semibold transition ${
                    isActive
                      ? 'bg-[#1d6ef5] text-white shadow-sm'
                      : 'text-slate-700 hover:text-[#0a2558] hover:bg-slate-100/90'
                  }`}
                >
                  {t(item.label, lang)}
                  {hasChildren && <ChevronDown className="w-3.5 h-3.5 opacity-60 group-hover:rotate-180 transition-transform" />}
                </Link>

                {hasChildren && (
                  <div className="opacity-0 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto transition-all duration-200 absolute left-0 top-full pt-2 w-64 z-50">
                    <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 p-2 ring-1 ring-black/5">
                      {item.children.map((child) => (
                        <Link
                          key={child._id}
                          href={child.resolvedUrl || '/'}
                          target={child.openInNewTab ? '_blank' : undefined}
                          className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition ${
                            pathname === child.resolvedUrl
                              ? 'bg-[#6d4aff]/10 text-[#6d4aff] font-semibold'
                              : 'text-slate-700 hover:bg-[#1e1348]/5 hover:text-[#1e1348]'
                          }`}
                        >
                          <span>{t(child.label, lang)}</span>
                          <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-40" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <Link
            href="/admissions"
            className="ml-2 inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#facc15] hover:bg-yellow-300 hover:-translate-y-0.5 text-[#0a2558] text-xs font-extrabold shadow-sm hover:shadow-md transition-all duration-200"
          >
            {lang === 'km' ? 'ចុះឈ្មោះ' : 'Apply Now'}
          </Link>
        </nav>

        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden overflow-hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2 max-h-[75vh] overflow-y-auto shadow-lg"
          >
            {menus.map((item) => (
              <div key={item._id} className="space-y-1">
                <Link
                  href={item.resolvedUrl || '/'}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2 rounded-xl font-semibold text-sm text-slate-800 hover:bg-slate-100"
                >
                  {t(item.label, lang)}
                </Link>
                {item.children?.length > 0 && (
                  <div className="pl-4 border-l-2 border-[#6d4aff]/40 space-y-1 ml-3">
                    {item.children.map((child) => (
                      <Link
                        key={child._id}
                        href={child.resolvedUrl || '/'}
                        onClick={() => setMobileOpen(false)}
                        className="block px-3 py-1.5 text-sm text-slate-600 hover:text-[#1e1348]"
                      >
                        {t(child.label, lang)}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <Link
              href="/admissions"
              onClick={() => setMobileOpen(false)}
              className="block text-center mt-3 px-4 py-2.5 rounded-full bg-[#facc15] text-[#0a2558] text-sm font-extrabold"
            >
              {lang === 'km' ? 'ចុះឈ្មោះចូលរៀន' : 'Apply for Admission'}
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export function PublicFooter({ settings, footerMenus = [] }) {
  const { lang } = useLanguage();

  return (
    <footer className="bg-gradient-to-b from-[#0a2558] to-[#06183b] text-slate-300 mt-20">
      <div className="max-w-7xl mx-auto px-4 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <Reveal delay={0} className="md:col-span-5">
          <div className="flex items-center gap-3 mb-4">
            <img
              src={resolveMediaUrl(settings?.logoUrl || '/images/school-logo.jpg')}
              alt={t(settings?.schoolName, lang, 'SmartEdu International School')}
              className="w-11 h-11 rounded-xl object-cover border-2 border-[#facc15]/60 shrink-0"
            />
            <div>
              <div className="font-bold text-white text-base leading-tight">
                {t(settings?.schoolName, lang, 'SmartEdu International School')}
              </div>
              <div className="text-xs text-[#facc15]">{t(settings?.tagline, lang)}</div>
            </div>
          </div>
          <p className="text-sm text-slate-300/90 leading-relaxed max-w-md">
            {t(settings?.footerDescription, lang)}
          </p>
          <div className="flex flex-wrap gap-2 mt-5">
            {settings?.socialLinks?.facebook && (
              <a href={settings.socialLinks.facebook} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#1d6ef5] text-xs font-medium text-white transition">
                Facebook
              </a>
            )}
            {settings?.socialLinks?.telegram && (
              <a href={settings.socialLinks.telegram} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#1d6ef5] text-xs font-medium text-white transition">
                Telegram
              </a>
            )}
            {settings?.socialLinks?.youtube && (
              <a href={settings.socialLinks.youtube} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-rose-600 text-xs font-medium text-white transition">
                YouTube
              </a>
            )}
          </div>
        </Reveal>

        <Reveal delay={100} className="md:col-span-3">
          <h3 className="text-xs font-bold text-[#facc15] uppercase tracking-wider mb-4">
            {lang === 'km' ? 'តំណភ្ជាប់រហ័ស' : 'Quick Links'}
          </h3>
          <ul className="space-y-2.5 text-sm">
            {footerMenus.map((m) => (
              <li key={m._id}>
                <Link href={m.resolvedUrl || '/'} className="hover:text-white hover:translate-x-1 inline-block transition-transform">
                  {t(m.label, lang)}
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={200} className="md:col-span-4">
          <h3 className="text-xs font-bold text-[#facc15] uppercase tracking-wider mb-4">
            {lang === 'km' ? 'ព័ត៌មានទំនាក់ទំនង' : 'Campus Contact'}
          </h3>
          <div className="space-y-3 text-sm bg-white/5 rounded-2xl p-5 border border-white/10">
            {settings?.address && (
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#facc15] shrink-0 mt-0.5" />
                <span>{t(settings.address, lang)}</span>
              </p>
            )}
            {settings?.phone && (
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#facc15] shrink-0" />
                <span>{settings.phone}</span>
              </p>
            )}
            {settings?.email && (
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#facc15] shrink-0" />
                <span>{settings.email}</span>
              </p>
            )}
          </div>
        </Reveal>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-xs text-slate-400 px-4">
        {t(settings?.copyrightText, lang, '© 2026 SmartEdu International School')}
      </div>
      <ScrollToTopButton />
    </footer>
  );
}

export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setVisible(scrollTop > 280);
      setProgress(docHeight > 0 ? Math.min(1, scrollTop / docHeight) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const radius = 20;
  const circumference = 2 * Math.PI * radius;

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          aria-label="Scroll to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          initial={{ opacity: 0, scale: 0.7, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.7, y: 16 }}
          whileHover={{ scale: 1.08, y: -2 }}
          whileTap={{ scale: 0.94 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-6 right-6 z-40 w-12 h-12 rounded-full bg-[#0a2558]/95 text-[#facc15] shadow-xl border border-white/15 backdrop-blur-md flex items-center justify-center cursor-pointer"
        >
          <svg className="absolute inset-0 w-12 h-12 -rotate-90 pointer-events-none" viewBox="0 0 48 48">
            <circle cx="24" cy="24" r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="#1d6ef5"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
            />
          </svg>
          <ArrowUp className="w-5 h-5 relative z-10" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export function FloatingContactBar({ settings }) {
  const { lang } = useLanguage();
  const pathname = usePathname();
  const [hasAdminToken, setHasAdminToken] = useState(false);

  useEffect(() => {
    try {
      setHasAdminToken(Boolean(localStorage.getItem('school_access_token')));
    } catch {
      setHasAdminToken(false);
    }
  }, []);

  const editHref =
    pathname === '/'
      ? '/admin/website/homepage'
      : pathname.startsWith('/news')
      ? '/admin/website/contents'
      : pathname.startsWith('/events')
      ? '/admin/website/events'
      : pathname.startsWith('/forms')
      ? '/admin/website/forms'
      : pathname.startsWith('/teachers')
      ? '/admin/school/teachers'
      : '/admin/website/pages';

  const telegramUrl = settings?.socialLinks?.telegram;
  const phone = settings?.phone;
  if (!telegramUrl && !phone && !hasAdminToken) return null;

  return (
    <div className="fixed bottom-5 left-5 z-40 flex flex-wrap items-center gap-2">
      {telegramUrl && (
        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-bold shadow-xl border border-white/20 transition-transform hover:-translate-y-0.5"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{lang === 'km' ? 'សួរតាម Telegram' : 'Telegram'}</span>
        </a>
      )}
      {phone && (
        <a
          href={`tel:${phone}`}
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#0a2558] hover:bg-[#154296] text-[#facc15] text-xs font-bold shadow-xl border border-white/15 transition-transform hover:-translate-y-0.5"
          title={phone}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>{lang === 'km' ? 'ហៅទូរស័ព្ទ' : 'Call'}</span>
        </a>
      )}
      {hasAdminToken && (
        <Link
          href={editHref}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#facc15] hover:bg-yellow-300 text-[#0a2558] text-xs font-extrabold shadow-xl border border-black/10 transition-transform hover:-translate-y-0.5"
          title="Edit this section in Admin Console"
        >
          <SquarePen className="w-3.5 h-3.5" />
          <span>{lang === 'km' ? 'កែប្រែទំព័រនេះ' : 'Edit Content'}</span>
        </Link>
      )}
    </div>
  );
}
