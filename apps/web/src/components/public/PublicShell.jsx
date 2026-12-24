'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Reveal } from './Motion';
import {
  Menu,
  X,
  ChevronDown,
  ChevronRight,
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
  Newspaper,
  CalendarDays,
  Users,
  Images,
  ShieldCheck,
  Search,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { t, resolveMediaUrl } from '@/lib/api';

const MenuBannerContext = createContext([]);

export function normalizePath(url = '/') {
  const raw = String(url || '/').split('?')[0].split('#')[0].replace(/\/+$/, '');
  return raw || '/';
}

export function isMenuUrlActive(pathname, resolvedUrl) {
  const current = normalizePath(pathname);
  const target = normalizePath(resolvedUrl);
  if (target === '/') return current === '/';
  return current === target || current.startsWith(`${target}/`);
}

export function MenuBannerProvider({ menus = [], children }) {
  return <MenuBannerContext.Provider value={menus}>{children}</MenuBannerContext.Provider>;
}

export function useMenuBanner(fallback = '') {
  const menus = useContext(MenuBannerContext);
  const pathname = usePathname();
  const cleanPath = normalizePath(pathname);

  // 1. Exact match first
  for (const parent of menus || []) {
    for (const child of parent.children || []) {
      const childPath = normalizePath(child.resolvedUrl);
      if (childPath === cleanPath) {
        return child.bannerImage || parent.bannerImage || fallback || '';
      }
    }
    const parentPath = normalizePath(parent.resolvedUrl);
    if (parentPath === cleanPath && parent.bannerImage) {
      return parent.bannerImage;
    }
  }

  // 2. Prefix fallback for detail sub-routes (/news/[slug], /events/[slug], /careers/[slug], /programs/[slug])
  let bestLen = 0;
  let bestBanner = '';
  for (const parent of menus || []) {
    for (const child of parent.children || []) {
      const childPath = normalizePath(child.resolvedUrl);
      if (childPath !== '/' && cleanPath.startsWith(`${childPath}/`) && childPath.length > bestLen) {
        const img = child.bannerImage || parent.bannerImage;
        if (img) {
          bestLen = childPath.length;
          bestBanner = img;
        }
      }
    }
    const parentPath = normalizePath(parent.resolvedUrl);
    if (parentPath !== '/' && cleanPath.startsWith(`${parentPath}/`) && parentPath.length > bestLen && parent.bannerImage) {
      bestLen = parentPath.length;
      bestBanner = parent.bannerImage;
    }
  }
  return bestBanner || fallback || '';
}

export function useMenuBreadcrumb() {
  const menus = useContext(MenuBannerContext);
  const pathname = usePathname();
  const cleanPath = normalizePath(pathname);
  if (cleanPath === '/') return { parent: null, current: null };

  for (const parent of menus || []) {
    for (const child of parent.children || []) {
      if (isMenuUrlActive(cleanPath, child.resolvedUrl)) {
        return { parent, current: child };
      }
    }
    if (isMenuUrlActive(cleanPath, parent.resolvedUrl)) {
      return { parent: null, current: parent };
    }
  }
  return { parent: null, current: null };
}

export function PageBreadcrumb({ currentTitle = '', className = '' }) {
  const { lang } = useLanguage();
  const { parent, current } = useMenuBreadcrumb();
  const homeLabel = lang === 'km' ? 'ទំព័រដើម' : 'Home';
  const currentLabel = currentTitle || (current ? t(current.label, lang) : '');
  const showParent = parent && (!current || normalizePath(parent.resolvedUrl) !== normalizePath(current.resolvedUrl));

  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex flex-wrap items-center gap-1.5 text-xs text-blue-100/90 mb-3 ${className}`}
    >
      <Link href="/" className="hover:text-[#facc15] transition font-medium">
        {homeLabel}
      </Link>
      {showParent && (
        <>
          <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
          <Link href={parent.resolvedUrl || '/'} className="hover:text-[#facc15] transition font-medium">
            {t(parent.label, lang)}
          </Link>
        </>
      )}
      {currentLabel && (
        <>
          <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
          <span className="text-[#facc15] font-semibold truncate max-w-[260px] sm:max-w-md" aria-current="page">
            {currentLabel}
          </span>
        </>
      )}
    </nav>
  );
}

export function PublicHeader({ settings, menus = [] }) {
  const { lang, setLang } = useLanguage();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMobileGroups, setOpenMobileGroups] = useState({});
  const [scrolled, setScrolled] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const announcement = settings?.announcementBar;
  const announcementText = t(announcement?.text, lang);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    const activeGroup = menus.find(
      (item) =>
        Array.isArray(item.children) &&
        item.children.length > 0 &&
        (isMenuUrlActive(pathname, item.resolvedUrl) || item.children.some((c) => isMenuUrlActive(pathname, c.resolvedUrl)))
    );
    if (activeGroup) {
      setOpenMobileGroups((prev) => ({ ...prev, [activeGroup._id]: true }));
    }
  }, [pathname, menus]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const headerStyle = settings?.theme?.headerStyle || 'light';
  const isBrandHeader = headerStyle === 'brand';
  const ctaUrl = settings?.headerCtaUrl || '/admissions';
  const ctaLabel = t(settings?.headerCtaLabel, lang, lang === 'km' ? 'ចុះឈ្មោះចូលរៀន' : 'Apply Now');

  return (
    <header
      style={isBrandHeader ? { backgroundColor: 'var(--brand-primary, #0a2558)' } : undefined}
      className={`sticky top-0 z-40 transition-all duration-300 border-b ${
        isBrandHeader
          ? 'text-white border-white/15 shadow-md'
          : headerStyle === 'glass'
            ? 'bg-white/75 backdrop-blur-xl border-white/40 shadow-sm'
            : scrolled
              ? 'bg-white/95 backdrop-blur-lg border-slate-200 shadow-[0_8px_30px_rgba(30,19,72,0.08)]'
              : 'bg-white/90 backdrop-blur-md border-slate-200/80 shadow-[0_1px_12px_rgba(15,41,66,0.05)]'
      }`}
    >
      {announcement?.enabled && announcementText && !noticeDismissed && (
        <div
          style={{ backgroundColor: announcement.bgColor || 'var(--brand-secondary, #1d6ef5)' }}
          className="text-white text-xs font-semibold px-4 py-2 relative"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 pr-6 text-center">
            <Link href={announcement.linkUrl || '/apply'} className="hover:underline inline-flex items-center gap-1.5">
              <span>{announcementText}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setNoticeDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-white/20 transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {/* Top Utility Bar */}
      <div style={{ backgroundColor: 'var(--brand-primary, #0a2558)' }} className="text-slate-200 text-[11px] sm:text-xs border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            {settings?.phone && (
              <a href={`tel:${settings.phone}`} className="inline-flex items-center gap-1.5 hover:text-white transition whitespace-nowrap">
                <Phone className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                <span>{settings.phone}</span>
              </a>
            )}
            {settings?.email && (
              <a href={`mailto:${settings.email}`} className="inline-flex items-center gap-1.5 hover:text-white transition min-w-0">
                <Mail className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                <span className="truncate max-w-[190px] sm:max-w-none">{settings.email}</span>
              </a>
            )}
            {settings?.workingHours && (
              <span className="inline-flex items-center gap-1.5 text-slate-300 whitespace-nowrap">
                <Clock className="w-3.5 h-3.5 text-[#facc15] shrink-0" /> {t(settings.workingHours, lang)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Segmented Language Switcher with Flags */}
            <LanguageSwitcher variant="dark" compact />

            <Link
              href="/portal"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold transition whitespace-nowrap"
            >
              <GraduationCap className="w-3.5 h-3.5 text-[#facc15]" /> {lang === 'km' ? 'ប្រព័ន្ធមាតាបិតា' : 'Parent Portal'}
            </Link>

            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[#facc15] font-semibold transition whitespace-nowrap"
            >
              <Lock className="w-3 h-3" /> {lang === 'km' ? 'ចូលគណនី' : 'Sign In'}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="max-w-7xl mx-auto px-4 h-18 py-2.5 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 min-w-0 group">
          <img
            src={resolveMediaUrl(settings?.logoUrl || '/images/school-logo.jpg')}
            alt={t(settings?.schoolName, lang, 'School Portal')}
            className="w-11 h-11 rounded-xl object-cover border-2 border-[#1d6ef5]/30 group-hover:border-[#1d6ef5] group-hover:scale-105 shadow-sm shrink-0 transition-all duration-300"
          />
          <div className="min-w-0">
            <div className={`text-sm sm:text-base font-extrabold truncate tracking-tight ${isBrandHeader ? 'text-white' : 'text-[#0a2558]'}`}>
              {t(settings?.schoolName, lang, 'School Portal')}
            </div>
            <div className={`text-[11px] font-semibold truncate ${isBrandHeader ? 'text-[#facc15]' : 'text-[#1d6ef5]'}`}>
              {t(settings?.tagline, lang, 'Inspiring Excellence, Building Future Leaders')}
            </div>
          </div>
        </Link>

        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-0.5">
          {menus.map((item, idx) => {
            const hasChildren = Array.isArray(item.children) && item.children.length > 0;
            const isActive =
              isMenuUrlActive(pathname, item.resolvedUrl) ||
              item.children?.some((c) => isMenuUrlActive(pathname, c.resolvedUrl));
            const alignRight = idx >= Math.floor(menus.length / 2);
            return (
              <div key={item._id} className="relative group">
                <Link
                  href={item.resolvedUrl || '/'}
                  target={item.openInNewTab ? '_blank' : undefined}
                  rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  aria-haspopup={hasChildren ? 'true' : undefined}
                  style={isActive ? { backgroundColor: 'var(--brand-secondary, #1d6ef5)' } : undefined}
                  className={`relative inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-[13px] font-semibold transition ${
                    isActive
                      ? 'text-white shadow-sm'
                      : isBrandHeader
                        ? 'text-blue-100 hover:text-white hover:bg-white/10'
                        : 'text-slate-700 hover:text-[#0a2558] hover:bg-slate-100/90'
                  }`}
                >
                  {t(item.label, lang)}
                  {hasChildren && <ChevronDown className="w-3.5 h-3.5 opacity-60 group-hover:rotate-180 transition-transform" />}
                </Link>

                {hasChildren && (
                  <div
                    className={`opacity-0 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto transition-all duration-200 absolute ${
                      alignRight ? 'right-0' : 'left-0'
                    } top-full pt-2 w-max min-w-[210px] max-w-[290px] z-50`}
                  >
                    <div
                      style={{ borderTopColor: 'var(--brand-secondary, #1d6ef5)' }}
                      className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 border-t-2 p-2 ring-1 ring-black/5"
                    >
                      {item.children.map((child) => {
                        const childActive = isMenuUrlActive(pathname, child.resolvedUrl);
                        return (
                          <Link
                            key={child._id}
                            href={child.resolvedUrl || '/'}
                            target={child.openInNewTab ? '_blank' : undefined}
                            rel={child.openInNewTab ? 'noopener noreferrer' : undefined}
                            aria-current={childActive ? 'page' : undefined}
                            style={
                              childActive
                                ? {
                                    backgroundColor: 'color-mix(in srgb, var(--brand-secondary, #1d6ef5) 12%, transparent)',
                                    color: 'var(--brand-secondary, #1d6ef5)',
                                  }
                                : undefined
                            }
                            className={`group/item flex items-center justify-between gap-4 px-3.5 py-2 rounded-xl text-[13px] font-medium transition ${
                              childActive
                                ? 'font-bold'
                                : 'text-slate-700 hover:bg-slate-100/80 hover:text-[#0a2558]'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span
                                style={childActive ? { backgroundColor: 'var(--brand-secondary, #1d6ef5)' } : undefined}
                                className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${
                                  childActive ? '' : 'bg-slate-300 group-hover/item:bg-slate-500'
                                }`}
                              />
                              <span className="whitespace-nowrap">{t(child.label, lang)}</span>
                            </span>
                            <ArrowRight
                              style={{ color: 'var(--brand-secondary, #1d6ef5)' }}
                              className={`w-3.5 h-3.5 shrink-0 transition-all ${
                                childActive
                                  ? 'opacity-100'
                                  : 'opacity-0 -translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0'
                              }`}
                            />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <Link
            href="/search"
            aria-label="Search Website"
            aria-current={pathname === '/search' ? 'page' : undefined}
            title={lang === 'km' ? 'ស្វែងរក' : 'Search'}
            style={pathname === '/search' ? { backgroundColor: 'var(--brand-secondary, #1d6ef5)' } : undefined}
            className={`ml-1 p-2 rounded-full transition ${
              pathname === '/search'
                ? 'text-white shadow-sm'
                : isBrandHeader
                  ? 'text-blue-100 hover:text-white hover:bg-white/10'
                  : 'text-slate-600 hover:text-[#0a2558] hover:bg-slate-100'
            }`}
          >
            <Search className="w-4 h-4" />
          </Link>
          <Link
            href={ctaUrl}
            style={{ backgroundColor: 'var(--brand-accent, #facc15)', color: 'var(--brand-primary, #0a2558)' }}
            className="ml-2 inline-flex items-center gap-1.5 px-5 py-2 rounded-full hover:brightness-105 hover:-translate-y-0.5 text-xs font-extrabold shadow-sm hover:shadow-md transition-all duration-200"
          >
            {ctaLabel}
          </Link>
        </nav>

        <div className="lg:hidden flex items-center gap-1.5">
          <Link
            href="/search"
            aria-label="Search Website"
            className={`p-2 rounded-xl border transition ${
              isBrandHeader
                ? 'border-white/20 text-white hover:bg-white/10'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Search className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 bg-white"
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden fixed inset-0 top-[108px] bg-slate-950/35 backdrop-blur-[1px] z-30"
              aria-hidden="true"
            />
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden relative z-40 bg-white border-t border-slate-200 px-4 py-4 space-y-1.5 max-h-[75vh] overflow-y-auto shadow-xl"
            >
              {menus.map((item) => {
                const hasChildren = Array.isArray(item.children) && item.children.length > 0;
                const parentActive =
                  isMenuUrlActive(pathname, item.resolvedUrl) ||
                  item.children?.some((c) => isMenuUrlActive(pathname, c.resolvedUrl));
                const isGroupOpen = Boolean(openMobileGroups[item._id]);

                return (
                  <div key={item._id} className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Link
                        href={item.resolvedUrl || '/'}
                        target={item.openInNewTab ? '_blank' : undefined}
                        rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                        onClick={() => setMobileOpen(false)}
                        aria-current={parentActive ? 'page' : undefined}
                        style={
                          parentActive
                            ? {
                                backgroundColor: 'color-mix(in srgb, var(--brand-secondary, #1d6ef5) 10%, transparent)',
                                color: 'var(--brand-secondary, #1d6ef5)',
                              }
                            : undefined
                        }
                        className={`flex-1 block px-3 py-2.5 rounded-xl text-sm transition ${
                          parentActive ? 'font-bold' : 'font-semibold text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        {t(item.label, lang)}
                      </Link>
                      {hasChildren && (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMobileGroups((prev) => ({ ...prev, [item._id]: !prev[item._id] }))
                          }
                          aria-label={`Toggle ${t(item.label, lang)} submenu`}
                          aria-expanded={isGroupOpen}
                          className="p-2.5 rounded-xl text-slate-500 hover:text-[#0a2558] hover:bg-slate-100 transition cursor-pointer"
                        >
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ${isGroupOpen ? 'rotate-180' : ''}`}
                          />
                        </button>
                      )}
                    </div>
                    {hasChildren && isGroupOpen && (
                      <div className="pl-4 border-l-2 border-[#1d6ef5]/40 space-y-1 ml-3 py-1">
                        {item.children.map((child) => {
                          const childActive = isMenuUrlActive(pathname, child.resolvedUrl);
                          return (
                            <Link
                              key={child._id}
                              href={child.resolvedUrl || '/'}
                              target={child.openInNewTab ? '_blank' : undefined}
                              rel={child.openInNewTab ? 'noopener noreferrer' : undefined}
                              onClick={() => setMobileOpen(false)}
                              aria-current={childActive ? 'page' : undefined}
                              style={
                                childActive
                                  ? {
                                      backgroundColor: 'color-mix(in srgb, var(--brand-secondary, #1d6ef5) 12%, transparent)',
                                      color: 'var(--brand-secondary, #1d6ef5)',
                                    }
                                  : undefined
                              }
                              className={`block px-3 py-1.5 rounded-lg text-sm transition ${
                                childActive ? 'font-bold' : 'text-slate-600 hover:text-[#0a2558] hover:bg-slate-50'
                              }`}
                            >
                              {t(child.label, lang)}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
              <Link
                href={ctaUrl}
                onClick={() => setMobileOpen(false)}
                style={{ backgroundColor: 'var(--brand-accent, #facc15)', color: 'var(--brand-primary, #0a2558)' }}
                className="block text-center mt-3 px-4 py-2.5 rounded-full text-sm font-extrabold shadow-sm"
              >
                {t(settings?.headerCtaLabel, lang, lang === 'km' ? 'ចុះឈ្មោះចូលរៀន' : 'Apply for Admission')}
              </Link>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}

export function PublicFooter({ settings, footerMenus = [], exploreMenus = [] }) {
  const { lang } = useLanguage();
  const ctaUrl = settings?.headerCtaUrl || '/admissions';
  const ctaLabel = t(settings?.headerCtaLabel, lang, lang === 'km' ? 'ដាក់ពាក្យចូលរៀន' : 'Apply for Admission');

  const fallbackExploreLinks = [
    { _id: 'exp-portal', resolvedUrl: '/portal', label: { km: 'ប្រព័ន្ធមាតាបិតា និងសិស្ស', en: 'Parent & Student Portal' }, icon: GraduationCap },
    { _id: 'exp-calendar', resolvedUrl: '/calendar', label: { km: 'ប្រតិទិនសាលា', en: 'School Calendar' }, icon: CalendarDays },
    { _id: 'exp-news', resolvedUrl: '/news', label: { km: 'ព័ត៌មាន និងសេចក្តីជូនដំណឹង', en: 'News & Announcements' }, icon: Newspaper },
    { _id: 'exp-teachers', resolvedUrl: '/teachers', label: { km: 'គណៈគ្រប់គ្រង និងគ្រូបង្រៀន', en: 'Teachers & Staff' }, icon: Users },
    { _id: 'exp-photos', resolvedUrl: '/gallery/photos', label: { km: 'កម្រងរូបភាព', en: 'Photo Gallery' }, icon: Images },
    { _id: 'exp-admin', resolvedUrl: '/admin/login', label: { km: 'ចូលគណនី', en: 'Sign In' }, icon: ShieldCheck },
  ];
  const exploreItems = exploreMenus.length > 0 ? exploreMenus : fallbackExploreLinks;

  return (
    <footer
      style={{
        background: 'linear-gradient(180deg, var(--brand-primary, #0a2558) 0%, #05122b 100%)',
        borderTopColor: 'var(--brand-accent, #facc15)',
      }}
      className="relative overflow-hidden text-slate-300 mt-20 border-t-4"
    >
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-[#1d6ef5]/10 blur-3xl" />
      <div className="relative max-w-7xl mx-auto px-4 py-12 sm:py-14 grid grid-cols-2 lg:grid-cols-12 gap-x-5 gap-y-8 lg:gap-10">
        <Reveal delay={0} className="col-span-2 lg:col-span-4">
          <div className="flex items-center gap-3 mb-4">
            <img
              src={resolveMediaUrl(settings?.logoUrl || '/images/school-logo.jpg')}
              alt={t(settings?.schoolName, lang, 'School Portal')}
              className="w-12 h-12 rounded-2xl object-cover border-2 border-[#facc15]/70 shadow-md shrink-0"
            />
            <div>
              <div className="font-extrabold text-white text-base leading-tight">
                {t(settings?.schoolName, lang, 'School Portal')}
              </div>
              <div className="text-xs font-medium text-[#facc15] mt-0.5">{t(settings?.tagline, lang)}</div>
            </div>
          </div>
          <p className="text-sm text-slate-300/90 leading-relaxed max-w-sm">
            {t(settings?.footerDescription, lang)}
          </p>
          <div className="flex flex-wrap gap-2.5 mt-5">
            {settings?.socialLinks?.facebook && (
              <a
                href={settings.socialLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/10 hover:bg-[#1877F2] border border-white/15 text-xs font-semibold text-white transition hover:-translate-y-0.5 shadow-sm"
              >
                <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                </svg>
                <span>Facebook</span>
              </a>
            )}
            {settings?.socialLinks?.telegram && (
              <a
                href={settings.socialLinks.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/10 hover:bg-[#229ED9] border border-white/15 text-xs font-semibold text-white transition hover:-translate-y-0.5 shadow-sm"
              >
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span>Telegram</span>
              </a>
            )}
            {settings?.socialLinks?.youtube && (
              <a
                href={settings.socialLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/10 hover:bg-[#FF0000] border border-white/15 text-xs font-semibold text-white transition hover:-translate-y-0.5 shadow-sm"
              >
                <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
                <span>YouTube</span>
              </a>
            )}
            {settings?.socialLinks?.tiktok && (
              <a
                href={settings.socialLinks.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/10 hover:bg-slate-800 border border-white/15 text-xs font-semibold text-white transition hover:-translate-y-0.5 shadow-sm"
              >
                <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.3z" />
                </svg>
                <span>TikTok</span>
              </a>
            )}
          </div>
        </Reveal>

        <Reveal delay={80} className="col-span-1 lg:col-span-2 min-w-0">
          <h3 className="text-xs font-extrabold text-[#facc15] uppercase tracking-wider mb-3.5">
            {t(settings?.footerQuickLinksTitle, lang, lang === 'km' ? 'តំណភ្ជាប់រហ័ស' : 'Quick Links')}
          </h3>
          <ul className="space-y-2.5 text-xs sm:text-sm">
            {footerMenus.slice(0, 8).map((m) => (
              <li key={m._id}>
                <Link
                  href={m.resolvedUrl || '/'}
                  target={m.openInNewTab ? '_blank' : undefined}
                  rel={m.openInNewTab ? 'noopener noreferrer' : undefined}
                  className="group inline-flex items-center gap-2 text-slate-300 hover:text-white transition"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-[#facc15]/80 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  <span>{t(m.label, lang)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={140} className="col-span-1 lg:col-span-2 min-w-0">
          <h3 className="text-xs font-extrabold text-[#facc15] uppercase tracking-wider mb-3.5">
            {t(settings?.footerExploreTitle, lang, lang === 'km' ? 'ស្វែងយល់បន្ថែម' : 'Explore School')}
          </h3>
          <ul className="space-y-2.5 text-xs sm:text-sm">
            {exploreItems.slice(0, 8).map((item) => {
              const Icon = item.icon || ChevronRight;
              return (
                <li key={item._id}>
                  <Link
                    href={item.resolvedUrl || '/'}
                    target={item.openInNewTab ? '_blank' : undefined}
                    rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                    className="group inline-flex items-center gap-2 text-slate-300 hover:text-white transition"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#facc15]/80 group-hover:text-[#facc15] transition shrink-0" />
                    <span>{t(item.label, lang)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Reveal>

        <Reveal delay={200} className="col-span-2 lg:col-span-4">
          <h3 className="text-xs font-extrabold text-[#facc15] uppercase tracking-wider mb-4">
            {t(settings?.footerContactTitle, lang, lang === 'km' ? 'ព័ត៌មានទំនាក់ទំនង' : 'Campus Contact')}
          </h3>
          <div className="space-y-3 text-sm bg-white/5 backdrop-blur-sm rounded-2xl p-5 border border-white/10 shadow-lg">
            {t(settings?.address, lang) && (
              <p className="flex items-start gap-2.5 text-slate-200">
                <MapPin className="w-4 h-4 text-[#facc15] shrink-0 mt-0.5" />
                <span className="leading-relaxed text-xs sm:text-sm">{t(settings.address, lang)}</span>
              </p>
            )}
            {settings?.phone && (
              <a href={`tel:${settings.phone}`} className="flex items-center gap-2.5 text-slate-200 hover:text-white transition">
                <Phone className="w-4 h-4 text-[#facc15] shrink-0" />
                <span className="font-semibold">{settings.phone}</span>
              </a>
            )}
            {settings?.email && (
              <a href={`mailto:${settings.email}`} className="flex items-center gap-2.5 text-slate-200 hover:text-white transition">
                <Mail className="w-4 h-4 text-[#facc15] shrink-0" />
                <span className="truncate">{settings.email}</span>
              </a>
            )}
            {t(settings?.workingHours, lang) && (
              <p className="flex items-center gap-2.5 text-slate-300 text-xs">
                <Clock className="w-4 h-4 text-[#facc15] shrink-0" />
                <span>{t(settings.workingHours, lang)}</span>
              </p>
            )}
            <div className="pt-2">
              <Link
                href={ctaUrl}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#facc15] hover:bg-yellow-300 text-[#0a2558] text-xs font-extrabold transition shadow-sm"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </Reveal>
      </div>

      <div className="relative border-t border-white/10 bg-black/20">
        <div className="max-w-7xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div>{t(settings?.copyrightText, lang, `© ${new Date().getFullYear()} ${t(settings?.schoolName, lang, 'School Portal')}`)}</div>
          <div className="flex flex-wrap items-center gap-4">
            {footerMenus.slice(0, 3).map((m) => (
              <Link key={m._id} href={m.resolvedUrl || '/'} className="hover:text-white transition">
                {t(m.label, lang)}
              </Link>
            ))}
            {!footerMenus.some((m) => (m.resolvedUrl || '').includes('/branches')) && (
              <Link href="/branches" className="hover:text-white transition">
                {lang === 'km' ? 'សាខាសាលា' : 'Our Campuses'}
              </Link>
            )}
          </div>
        </div>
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
      : pathname.startsWith('/gallery')
      ? '/admin/website/galleries'
      : pathname.startsWith('/documents')
      ? '/admin/website/documents'
      : pathname.startsWith('/careers')
      ? '/admin/school/careers'
      : pathname.startsWith('/branches')
      ? '/admin/school/branches'
      : pathname.startsWith('/apply')
      ? '/admin/website/inquiries'
      : '/admin/website/pages';

  const telegramUrl = settings?.socialLinks?.telegram;
  const phone = settings?.phone;
  if (!telegramUrl && !phone && !hasAdminToken) return null;

  return (
    <div className="fixed bottom-16 left-5 z-40 flex flex-wrap items-center gap-2">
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
      {/* {phone && (
        <a
          href={`tel:${phone}`}
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#0a2558] hover:bg-[#154296] text-[#facc15] text-xs font-bold shadow-xl border border-white/15 transition-transform hover:-translate-y-0.5"
          title={phone}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>{lang === 'km' ? 'ហៅទូរស័ព្ទ' : 'Call'}</span>
        </a>
      )} */}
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
