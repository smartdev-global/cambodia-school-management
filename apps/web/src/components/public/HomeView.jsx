'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  MapPin,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  Compass,
  Target,
  Quote,
  Award,
  Building2,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  Clock,
  Users,
  Trophy,
  ShieldCheck,
  Code2,
  Bot,
  Cpu,
  BrainCircuit,
  Eye,
  Lightbulb,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { t, resolveMediaUrl, stripDangerousHtml } from '@/lib/api';

const CARD_ICON_MAP = {
  compass: Compass,
  target: Target,
  eye: Eye,
  lightbulb: Lightbulb,
  sparkles: Sparkles,
  graduation: GraduationCap,
  award: Award,
  trophy: Trophy,
  shield: ShieldCheck,
  building: Building2,
  code: Code2,
  bot: Bot,
  cpu: Cpu,
  brain: BrainCircuit,
  check: CheckCircle2,
  users: Users,
};

const ICON_THEME_MAP = {
  navy: 'bg-[#0a2558] text-[#facc15]',
  gold: 'bg-[#facc15] text-[#0a2558]',
  blue: 'bg-[#1d6ef5] text-white',
  emerald: 'bg-emerald-600 text-white',
  rose: 'bg-rose-600 text-white',
  purple: 'bg-violet-600 text-white',
};

function getCardIconComponent(iconKey, FallbackIcon) {
  return (iconKey && CARD_ICON_MAP[iconKey]) || FallbackIcon;
}

function getCardAlignClass(itemAlign, fallbackAlign = 'left') {
  const align = itemAlign || fallbackAlign || 'left';
  if (align === 'center') return 'text-center';
  if (align === 'right') return 'text-right';
  if (align === 'justify') return 'text-justify';
  return 'text-left';
}

function getCardIconPosClass(itemAlign, fallbackAlign = 'left') {
  const align = itemAlign || fallbackAlign || 'left';
  if (align === 'center') return 'mx-auto';
  if (align === 'right') return 'ml-auto';
  return '';
}

function pickBi(enVal, kmVal, lang) {
  return lang === 'km' ? (kmVal || enVal || '') : (enVal || kmVal || '');
}

function SectionCtaButton({ sec, lang, align = 'center', dark = false }) {
  if (!sec?.ctaUrl) return null;
  const label = t(sec.ctaLabel, lang) || (lang === 'km' ? 'ស្វែងយល់បន្ថែម' : 'Learn More');
  const alignCls = align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left';
  return (
    <div className={`mt-8 ${alignCls}`}>
      <Link
        href={sec.ctaUrl}
        className={`group inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition shadow-sm ${
          dark
            ? 'bg-[#facc15] text-[#0a2558] hover:bg-yellow-300'
            : 'bg-[#0a2558] text-white hover:bg-[#154296]'
        }`}
      >
        {label} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
      </Link>
    </div>
  );
}

function buildDescriptionStyle(secStyle) {
  if (!secStyle || typeof secStyle !== 'object') return undefined;
  const s = {};
  if (secStyle.bold) s.fontWeight = 700;
  if (secStyle.italic) s.fontStyle = 'italic';
  const deco = [secStyle.underline ? 'underline' : '', secStyle.strikethrough ? 'line-through' : ''].filter(Boolean).join(' ');
  if (deco) s.textDecoration = deco;
  if (secStyle.fontSize) s.fontSize = secStyle.fontSize;
  if (secStyle.lineHeight) s.lineHeight = secStyle.lineHeight;
  if (secStyle.letterSpacing) s.letterSpacing = secStyle.letterSpacing;
  if (secStyle.textColor) s.color = secStyle.textColor;
  if (secStyle.textAlign) s.textAlign = secStyle.textAlign;
  if (secStyle.bgFill) {
    s.backgroundColor = secStyle.bgFill;
    s.borderRadius = '12px';
  }
  if (secStyle.accentBarColor) {
    s.borderLeft = `4px solid ${secStyle.accentBarColor}`;
    if (!secStyle.paddingLeft) s.paddingLeft = '14px';
  }
  if (Number(secStyle.paddingTop) > 0) s.paddingTop = `${secStyle.paddingTop}px`;
  if (Number(secStyle.paddingBottom) > 0) s.paddingBottom = `${secStyle.paddingBottom}px`;
  if (Number(secStyle.paddingLeft) > 0) s.paddingLeft = `${secStyle.paddingLeft}px`;
  if (Number(secStyle.paddingRight) > 0) s.paddingRight = `${secStyle.paddingRight}px`;
  if (Number(secStyle.heightPx) > 0) s.minHeight = `${secStyle.heightPx}px`;
  if (Number(secStyle.widthPx) > 0) {
    s.maxWidth = `${secStyle.widthPx}px`;
    s.width = '100%';
  }
  return Object.keys(s).length > 0 ? s : undefined;
}

function RichDescription({ content, secStyle, className = '' }) {
  if (!content) return null;
  const inlineStyle = buildDescriptionStyle(secStyle);
  const hasHtml = /<[a-z][\s\S]*>/i.test(content);
  if (hasHtml) {
    return (
      <div
        style={inlineStyle}
        className={`[&_h3]:text-base [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_li]:my-0.5 [&_p]:mb-2.5 [&_p:last-child]:mb-0 [&_strong]:font-bold [&_a]:underline ${className}`}
        dangerouslySetInnerHTML={{ __html: stripDangerousHtml(content) }}
      />
    );
  }
  return (
    <p style={inlineStyle} className={`whitespace-pre-line ${className}`}>
      {content}
    </p>
  );
}
import {
  Reveal,
  TiltCard,
  AnimatedCounter,
  CircularProgressRing,
  FloatingEducationShapes,
} from './Motion';

gsap.registerPlugin(ScrollTrigger);

function getSectionLayout(sec, defaults = {}) {
  const layout = sec?.layout || {};
  return {
    columns: layout.columns || defaults.columns || 3,
    headerAlign: layout.headerAlign || defaults.headerAlign || 'center',
    cardAlign: layout.cardAlign || defaults.cardAlign || 'left',
    justifyCards: layout.justifyCards || defaults.justifyCards || 'left',
  };
}

function alignTextClass(align) {
  if (align === 'center') return 'text-center';
  if (align === 'right') return 'text-right';
  return 'text-left';
}

function gridColsClass(columns) {
  if (columns === 1) return 'grid-cols-1';
  if (columns === 2) return 'grid-cols-1 md:grid-cols-2';
  if (columns === 4) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
  return 'grid-cols-1 md:grid-cols-3';
}

function flexCardWidthClass(columns) {
  if (columns === 1) return 'w-full';
  if (columns === 2) return 'w-full md:w-[calc(50%-12px)]';
  if (columns === 4) return 'w-full sm:w-[calc(50%-10px)] lg:w-[calc(25%-15px)]';
  return 'w-full md:w-[calc(33.333%-16px)]';
}

function renderCardGrid(layout, items, renderItem, gapClass = 'gap-6') {
  const effectiveColumns = layout.columns;

  if (layout.justifyCards === 'center' || layout.justifyCards === 'right') {
    const justifyCls = layout.justifyCards === 'center' ? 'justify-center' : 'justify-end';
    const itemWidth = flexCardWidthClass(effectiveColumns);
    return (
      <div className={`flex flex-wrap items-stretch ${gapClass} ${justifyCls}`}>
        {items.map((item, i) => (
          <div key={item?._id || i} className={`${itemWidth} flex flex-col`}>
            {renderItem(item, i)}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className={`grid items-stretch ${gridColsClass(effectiveColumns)} ${gapClass}`}>
      {items.map((item, i) => (
        <div key={item?._id || i} className="h-full flex flex-col">
          {renderItem(item, i)}
        </div>
      ))}
    </div>
  );
}

function PartnersCarousel({ items = [], lang }) {
  const [offset, setOffset] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const timer = setInterval(() => {
      setOffset((prev) => (prev + 1) % items.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [paused, items.length]);

  if (items.length === 0) return null;

  const visibleCount = Math.min(5, items.length);
  // Keep all cards mounted in a horizontal track so images never flash/remount on slide
  const trackItems = items.length > 1 ? [...items, ...items] : items;
  const cardWidthClass =
    visibleCount === 1
      ? 'w-full max-w-xs mx-auto'
      : visibleCount === 2
        ? 'w-1/2'
        : visibleCount === 3
          ? 'w-1/2 sm:w-1/3'
          : visibleCount === 4
            ? 'w-1/2 sm:w-1/4'
            : 'w-1/2 sm:w-1/3 lg:w-1/5';

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="space-y-5"
    >
      <div className="relative flex items-center gap-3 sm:gap-5">
        {items.length > 1 && (
          <button
            type="button"
            aria-label="Previous partner"
            onClick={() => setOffset((prev) => (prev - 1 + items.length) % items.length)}
            className="w-10 h-10 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[#0a2558] flex items-center justify-center shadow-sm hover:shadow transition shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div className="flex-1 overflow-hidden">
          <div
            style={{
              transform: items.length > 1 ? `translateX(-${(offset * 100) / visibleCount}%)` : undefined,
            }}
            className="flex transition-transform duration-700 ease-out"
          >
            {trackItems.map((item, idx) => {
              const label = lang === 'km' ? item.titleKm || item.titleEn : item.titleEn || item.titleKm;
              const imgSrc = item.imageUrl || item.logoUrl || item.image;
              const cardBody = (
                <div className="h-28 sm:h-32 w-full px-5 py-4 rounded-2xl bg-slate-50/70 hover:bg-white border border-slate-200/80 hover:border-slate-300 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col items-center justify-center gap-2 group">
                  {imgSrc ? (
                    <img
                      src={resolveMediaUrl(imgSrc)}
                      alt={label || 'Partner'}
                      className="max-h-16 sm:max-h-20 w-auto max-w-[160px] object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-[#0a2558] text-center">
                      {label || 'Partner'}
                    </div>
                  )}
                </div>
              );

              return (
                <div key={idx} className={`${cardWidthClass} shrink-0 px-2 sm:px-3`} title={label}>
                  {item.url ? (
                    <Link
                      href={item.url}
                      target={item.url.startsWith('http') ? '_blank' : undefined}
                      rel={item.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="block w-full"
                    >
                      {cardBody}
                    </Link>
                  ) : (
                    cardBody
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {items.length > 1 && (
          <button
            type="button"
            aria-label="Next partner"
            onClick={() => setOffset((prev) => (prev + 1) % items.length)}
            className="w-10 h-10 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[#0a2558] flex items-center justify-center shadow-sm hover:shadow transition shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {items.length > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {items.map((_, idx) => {
            const active = offset === idx;
            return (
              <button
                key={idx}
                type="button"
                aria-label={`Go to partner ${idx + 1}`}
                onClick={() => setOffset(idx)}
                style={active ? { backgroundColor: 'var(--brand-secondary, #1d6ef5)' } : undefined}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  active ? 'w-6' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function TestimonialsCarousel({ items = [], lang }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % items.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused, items.length]);

  if (items.length === 0) return null;
  const current = items[active] || items[0];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative max-w-4xl mx-auto"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -18, scale: 0.98 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white/10 backdrop-blur-md rounded-3xl p-8 sm:p-10 border border-[#17b5c8]/30 shadow-2xl"
        >
          <Quote className="w-8 h-8 text-[#facc15] mb-4" />
          <p className="text-base sm:text-xl text-slate-100 leading-relaxed font-medium">
            “{lang === 'km' ? current.quoteKm : current.quoteEn}”
          </p>
          <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between gap-4">
            <div>
              <div className="font-bold text-base text-[#facc15]">{current.name}</div>
              <div className="text-xs text-slate-300">{lang === 'km' ? current.roleKm : current.roleEn}</div>
            </div>
            {items.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous testimonial"
                  onClick={() => setActive((prev) => (prev - 1 + items.length) % items.length)}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next testimonial"
                  onClick={() => setActive((prev) => (prev + 1) % items.length)}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {items.length > 1 && (
        <div className="flex justify-center gap-2 mt-5">
          {items.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setActive(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === active ? 'w-7 bg-[#facc15]' : 'w-2 bg-white/30 hover:bg-white/50'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function HeroBannerSlider({ banners = [], sec, settings, lang }) {
  const heroBanners = banners.filter((b) => b.placement === 'hero');
  const slides = heroBanners.length > 0 ? heroBanners : [
    {
      _id: sec?._id || 'default-hero',
      title: sec?.title,
      subtitle: sec?.subtitle,
      imageUrl: sec?.imageUrl || '',
      ctaLabel: sec?.ctaLabel,
      ctaUrl: sec?.ctaUrl || '/admissions',
      tagline: settings?.schoolName,
    },
  ];
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (active >= slides.length) setActive(0);
  }, [slides.length, active]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const current = slides[active] || slides[0];
  const hasPhoto = Boolean(current?.imageUrl || current?.mobileImageUrl);
  const taglineText = t(current?.tagline, lang) || t(settings?.schoolName, lang);
  const titleText = t(current?.title, lang) || t(sec?.title, lang);
  const highlightText = t(current?.highlightTitle, lang);
  const subtitleText = t(current?.subtitle, lang) || t(sec?.subtitle, lang);
  const primaryLabel = t(current?.ctaLabel, lang) || t(sec?.ctaLabel, lang, lang === 'km' ? 'ស្វែងយល់អំពីសាលា' : 'Discover Our School');
  const primaryUrl = current?.ctaUrl || sec?.ctaUrl || '/admissions';
  const secondaryLabel = t(current?.secondaryCtaLabel, lang) || (lang === 'km' ? 'ស្វែងយល់អំពីសាលា' : 'Explore Campus');
  const secondaryUrl = current?.secondaryCtaUrl || '/about';
  const badgeText = t(current?.badgeText, lang);

  const highlights = [
    { icon: Users, en: 'Expert Teachers', km: 'គ្រូបង្រៀនជំនាញ', color: 'text-[#1d6ef5]' },
    { icon: Building2, en: 'Modern Facilities', km: 'បរិក្ខារទំនើប', color: 'text-[#1d6ef5]' },
    { icon: Trophy, en: 'Global Curriculum', km: 'កម្មវិធីសិក្សាអន្តរជាតិ', color: 'text-[#eab308]' },
    { icon: ShieldCheck, en: 'Safe & Caring Environment', km: 'បរិស្ថានសុវត្ថិភាព', color: 'text-[#1d6ef5]' },
  ];

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{
        background: 'linear-gradient(135deg, var(--brand-primary, #0a2558) 0%, var(--brand-secondary, #1d6ef5) 100%)',
      }}
      className="relative text-white overflow-hidden min-h-[560px] lg:min-h-[620px] flex flex-col justify-between"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={current?._id || active}
          initial={{ opacity: 0.35 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0.35 }}
          transition={{ duration: 0.55 }}
          className="absolute inset-0"
        >
          {current?.imageUrl && (
            <img
              src={resolveMediaUrl(current.imageUrl)}
              alt={titleText || 'Campus Banner'}
              fetchPriority="high"
              decoding="async"
              className="hidden md:block absolute inset-0 w-full h-full object-cover object-center"
            />
          )}
          {(current?.mobileImageUrl || current?.imageUrl) && (
            <img
              src={resolveMediaUrl(current.mobileImageUrl || current.imageUrl)}
              alt={titleText || 'Campus Banner'}
              fetchPriority="high"
              decoding="async"
              className="md:hidden absolute inset-0 w-full h-full object-cover object-center"
            />
          )}
          <div
            className={`absolute inset-0 ${
              hasPhoto
                ? 'bg-gradient-to-r from-[#0a2558]/90 via-[#154296]/55 to-transparent'
                : 'bg-gradient-to-r from-[#0a2558]/95 via-[#154296]/80 to-[#1d6ef5]/40'
            }`}
          />
          {hasPhoto && (
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a2558]/50 via-transparent to-transparent" />
          )}
        </motion.div>
      </AnimatePresence>

      {!hasPhoto && <FloatingEducationShapes />}

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-8 lg:pt-20 lg:pb-10 w-full flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            {taglineText && (
              <div className="mb-3 inline-flex flex-col">
                <span className="inline-flex items-center gap-2 text-[#facc15] font-bold italic text-lg sm:text-2xl tracking-wide drop-shadow">
                  <Sparkles className="w-4 h-4 text-[#facc15] shrink-0" />
                  {taglineText}
                </span>
                <span className="mt-1 h-0.5 w-36 rounded-full bg-gradient-to-r from-[#facc15] to-transparent" />
              </div>
            )}

            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.1] drop-shadow-sm">
              <span className="text-white">{titleText}</span>
              {highlightText && (
                <span className="block text-[#facc15] mt-1">{highlightText}</span>
              )}
            </h1>

            {subtitleText && (
              <p className="mt-4 text-sm sm:text-base lg:text-lg text-blue-50/95 leading-relaxed max-w-xl drop-shadow-sm">
                {subtitleText}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                href={primaryUrl}
                style={{ backgroundColor: 'var(--brand-accent, #facc15)', color: 'var(--brand-primary, #0a2558)' }}
                className="group inline-flex items-center gap-2 px-6 py-3 rounded-full font-extrabold text-sm hover:brightness-105 hover:-translate-y-0.5 shadow-lg shadow-black/25 transition-all duration-200"
              >
                <GraduationCap className="w-4 h-4" />
                {primaryLabel}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href={secondaryUrl}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-black/25 hover:bg-black/40 hover:-translate-y-0.5 text-white font-semibold text-sm border border-white/40 backdrop-blur-sm transition-all duration-200"
              >
                {secondaryLabel}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 hidden lg:flex justify-end items-center">
            {badgeText ? (
              <div className="w-44 h-44 rounded-full bg-[#0a2558]/55 backdrop-blur-md border border-white/25 flex flex-col items-center justify-center text-center p-5 shadow-2xl">
                <span className="text-lg font-extrabold italic text-white leading-snug whitespace-pre-line">
                  {badgeText}
                </span>
                <span className="mt-2 h-0.5 w-16 rounded-full bg-[#facc15]" />
              </div>
            ) : !hasPhoto ? (
              <TiltCard>
                <div className="animate-float-slow bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-6 space-y-4 shadow-2xl w-80">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#facc15] text-[#0a2558] flex items-center justify-center">
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs text-[#facc15] font-bold uppercase tracking-wider">
                          {lang === 'km' ? 'ការទទួលស្គាល់ K–12' : 'Accredited K–12'}
                        </div>
                        <div className="text-sm font-bold text-white">
                          {lang === 'km' ? 'MoEYS & STEM' : 'MoEYS & International'}
                        </div>
                      </div>
                    </div>
                    <CircularProgressRing percent={98} size={46} stroke={4} color="#facc15" />
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10 text-center">
                    {(sec?.items?.length >= 2
                      ? sec.items.slice(0, 2)
                      : [
                          { value: '99.2%', labelEn: 'Success Rate', labelKm: 'អត្រាជោគជ័យ' },
                          { value: '15+', labelEn: 'Years Experience', labelKm: 'ឆ្នាំនៃបទពិសោធន៍' },
                        ]
                    ).map((stat, idx) => (
                      <div key={idx} className="bg-white/5 rounded-xl p-3">
                        <div className={`text-2xl font-extrabold ${idx === 0 ? 'text-[#facc15]' : 'text-sky-300'}`}>
                          <AnimatedCounter value={stat.value} />
                        </div>
                        <div className="text-[11px] text-blue-100">
                          {lang === 'km' ? stat.labelKm || stat.labelEn : stat.labelEn}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </TiltCard>
            ) : null}
          </div>
        </div>
      </div>

      {/* Bottom feature highlight bar + slider dots */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-6 w-full flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-white/60 px-4 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 max-w-2xl">
          {highlights.map((h, i) => {
            const Icon = h.icon;
            return (
              <div key={i} className="flex items-center gap-2.5 sm:border-r last:border-r-0 border-slate-200/80 sm:pr-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                  <Icon className={`w-4 h-4 ${h.color}`} />
                </div>
                <span className="text-[11px] font-bold text-[#0a2558] leading-tight">
                  {lang === 'km' ? h.km : h.en}
                </span>
              </div>
            );
          })}
        </div>

        {slides.length > 1 && (
          <div className="flex items-center justify-center gap-2 self-center lg:self-end pb-1">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Banner slide ${idx + 1}`}
                onClick={() => setActive(idx)}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === active ? 'w-7 bg-[#facc15]' : 'w-2.5 bg-white/55 hover:bg-white'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous banner"
            onClick={() => setActive((prev) => (prev - 1 + slides.length) % slides.length)}
            className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/25 hover:bg-black/45 border border-white/30 text-white items-center justify-center backdrop-blur-sm transition cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Next banner"
            onClick={() => setActive((prev) => (prev + 1) % slides.length)}
            className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/25 hover:bg-black/45 border border-white/30 text-white items-center justify-center backdrop-blur-sm transition cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}
    </section>
  );
}

export function HomeView({ homepage, settings }) {
  const { lang } = useLanguage();
  const heroRef = useRef(null);
  const heroBgRef = useRef(null);
  const sections = homepage?.sections || [];
  const banners = homepage?.banners || [];
  const latestNews = homepage?.latestNews || [];
  const upcomingEvents = homepage?.upcomingEvents || [];
  const galleries = homepage?.galleries || [];

  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 28,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      if (heroBgRef.current) {
        gsap.to(heroBgRef.current, {
          yPercent: 18,
          scale: 1.1,
          ease: 'none',
          scrollTrigger: {
            trigger: heroEl,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, heroRef);

    return () => ctx.revert();
  }, []);

  const renderSection = (sec, idx) => {
    switch (sec.sectionType) {
      case 'hero_banner': {
        return <HeroBannerSlider key={sec._id} banners={banners} sec={sec} settings={settings} lang={lang} />;
      }

      case 'welcome_message': {
        const overlapsHero = idx > 0 && sections[idx - 1]?.sectionType === 'hero_banner';
        const subText = t(sec.subtitle, lang);
        const descText = t(sec.description, lang);
        const welcomeItems = Array.isArray(sec.items) ? sec.items : [];
        const layout = getSectionLayout(sec, { columns: Math.min(Math.max(welcomeItems.length, 1), 3), headerAlign: 'left', cardAlign: 'left', justifyCards: 'left' });
        return (
          <section
            key={sec._id}
            className={`max-w-7xl mx-auto px-4 relative z-10 ${overlapsHero ? '-mt-6 pt-2' : 'py-10'}`}
          >
            <Reveal>
              <div className="bg-white rounded-3xl border border-slate-200/90 border-t-4 border-t-[#1d6ef5] p-6 sm:p-8 lg:p-10 shadow-xl shadow-slate-900/5 hover:shadow-2xl transition-shadow duration-300 space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-10">
                  <div className={sec.imageUrl ? 'lg:col-span-7 min-w-0' : 'lg:col-span-12 max-w-3xl'}>
                    {subText && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#1d6ef5] text-xs font-bold uppercase tracking-wider">
                        <Sparkles className="w-3.5 h-3.5" /> {subText}
                      </span>
                    )}
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-2.5">{t(sec.title, lang)}</h2>
                    {descText && <RichDescription content={descText} secStyle={sec.style} className="text-slate-600 mt-3 leading-relaxed" />}
                    {sec.ctaUrl && (
                      <div className="mt-6">
                        <Link
                          href={sec.ctaUrl}
                          style={{ backgroundColor: 'var(--brand-accent, #facc15)', color: 'var(--brand-primary, #0a2558)' }}
                          className="group inline-flex items-center gap-2 px-6 py-3 rounded-full hover:brightness-105 hover:-translate-y-0.5 text-sm font-extrabold shadow-md transition-all"
                        >
                          {t(sec.ctaLabel, lang, 'Read More')} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                      </div>
                    )}
                  </div>
                  {sec.imageUrl && (
                    <div className="lg:col-span-5 w-full h-full">
                      <div className="relative w-full h-60 sm:h-72 lg:h-full lg:min-h-[260px] rounded-2xl overflow-hidden border border-slate-200/80 shadow-md ring-4 ring-blue-50/70">
                        <img
                          src={resolveMediaUrl(sec.imageUrl)}
                          alt={t(sec.title, lang)}
                          className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {welcomeItems.length === 1 && (() => {
                  const item = welcomeItems[0];
                  const badge = pickBi(item.badgeEn, item.badgeKm, lang);
                  const titleText = pickBi(item.titleEn, item.titleKm, lang);
                  const itemDesc = pickBi(item.descEn ?? item.textEn, item.descKm ?? item.textKm, lang);
                  const ctaText = pickBi(item.ctaLabelEn, item.ctaLabelKm, lang);
                  return (
                    <div className="pt-6 border-t border-slate-100">
                      <div className="bg-slate-50/80 rounded-2xl border border-slate-200/90 overflow-hidden hover:border-[#1d6ef5]/50 hover:shadow-md transition grid grid-cols-1 md:grid-cols-12 items-center">
                        {item.imageUrl && (
                          <div className="md:col-span-5 h-52 sm:h-60 md:h-full md:min-h-[220px] bg-slate-200 overflow-hidden">
                            <img
                              src={resolveMediaUrl(item.imageUrl)}
                              alt={titleText || ''}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                            />
                          </div>
                        )}
                        <div className={`${item.imageUrl ? 'md:col-span-7' : 'md:col-span-12'} p-6 sm:p-7 space-y-2.5 ${getCardAlignClass(item.textAlign, layout.cardAlign)}`}>
                          {badge && (
                            <span className={`inline-block w-fit px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-[#1d6ef5] text-[11px] font-bold uppercase tracking-wider ${getCardIconPosClass(item.textAlign, layout.cardAlign)}`}>
                              {badge}
                            </span>
                          )}
                          {titleText && (
                            <h3
                              style={item.titleColor ? { color: item.titleColor } : undefined}
                              className="font-extrabold text-[#0a2558] text-xl sm:text-2xl leading-snug"
                            >
                              {titleText}
                            </h3>
                          )}
                          {itemDesc && (
                            <p
                              style={item.textColor ? { color: item.textColor } : undefined}
                              className="text-sm text-slate-600 leading-relaxed whitespace-pre-line"
                            >
                              {itemDesc}
                            </p>
                          )}
                          {item.url && (
                            <div className="pt-2">
                              <Link
                                href={item.url}
                                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold shadow-xs transition"
                              >
                                {ctaText || (lang === 'km' ? 'មើលលម្អិត' : 'Learn More')} <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {welcomeItems.length > 1 && (
                  <div className="pt-6 border-t border-slate-100">
                    {renderCardGrid(
                      layout,
                      welcomeItems,
                      (item, i) => {
                        const badge = pickBi(item.badgeEn, item.badgeKm, lang);
                        const titleText = pickBi(item.titleEn, item.titleKm, lang);
                        const itemDesc = pickBi(item.descEn ?? item.textEn, item.descKm ?? item.textKm, lang);
                        const ctaText = pickBi(item.ctaLabelEn, item.ctaLabelKm, lang);
                        return (
                          <div
                            key={i}
                            className={`h-full bg-slate-50/70 rounded-2xl border border-slate-200 overflow-hidden hover:border-[#1d6ef5]/50 hover:shadow-md transition flex flex-col ${getCardAlignClass(item.textAlign, layout.cardAlign)}`}
                          >
                            {item.imageUrl && (
                              <div className="aspect-[16/10] bg-slate-200 overflow-hidden">
                                <img
                                  src={resolveMediaUrl(item.imageUrl)}
                                  alt={titleText || ''}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                                />
                              </div>
                            )}
                            <div className="p-5 flex-1 flex flex-col">
                              {badge && (
                                <span className={`inline-block w-fit px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold mb-2 ${getCardIconPosClass(item.textAlign, layout.cardAlign)}`}>
                                  {badge}
                                </span>
                              )}
                              {titleText && (
                                <h3
                                  style={item.titleColor ? { color: item.titleColor } : undefined}
                                  className="font-bold text-[#0a2558] text-base"
                                >
                                  {titleText}
                                </h3>
                              )}
                              {itemDesc && (
                                <p
                                  style={item.textColor ? { color: item.textColor } : undefined}
                                  className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed flex-1 whitespace-pre-line"
                                >
                                  {itemDesc}
                                </p>
                              )}
                              {item.url && (
                                <div className="mt-3 pt-1">
                                  <Link
                                    href={item.url}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1d6ef5] hover:underline"
                                  >
                                    {ctaText || (lang === 'km' ? 'មើលលម្អិត' : 'Learn More')} <ArrowRight className="w-3.5 h-3.5" />
                                  </Link>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      },
                      'gap-5'
                    )}
                  </div>
                )}
              </div>
            </Reveal>
          </section>
        );
      }

      case 'about_school':
        return (
          <section key={sec._id} className="py-16 overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <Reveal direction="right" className="lg:col-span-6">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1d6ef5]">
                  {t(sec.subtitle, lang) || (lang === 'km' ? 'អំពីស្ថាប័ន' : 'About Our School')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-1">{t(sec.title, lang)}</h2>
                <RichDescription content={t(sec.description, lang)} secStyle={sec.style} className="text-slate-600 mt-3 leading-relaxed [&_h3]:text-[#0a2558]" />
                {sec.ctaUrl && (
                  <Link href={sec.ctaUrl} className="group inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 rounded-full bg-[#facc15] text-xs font-extrabold text-[#0a2558] hover:bg-yellow-300 transition">
                    {t(sec.ctaLabel, lang, 'Learn More')} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                )}
              </Reveal>
              <div className="lg:col-span-6 space-y-4">
                {sec.imageUrl && (
                  <img
                    src={resolveMediaUrl(sec.imageUrl)}
                    alt={t(sec.title, lang)}
                    className="w-full h-56 rounded-2xl object-cover border border-slate-200 shadow-sm"
                  />
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {(sec.items || []).map((stat, i) => (
                    <Reveal key={i} delay={i * 100} direction="up">
                      <TiltCard>
                        <div className="bg-white rounded-2xl p-6 text-center border border-slate-200 shadow-sm hover:border-[#1d6ef5]/60 hover:shadow-lg transition-all duration-300">
                          <div className="text-3xl font-extrabold text-[#0a2558]">
                            <AnimatedCounter value={stat.value} />
                          </div>
                          <div className="text-xs font-medium text-slate-500 mt-1.5">
                            {pickBi(stat.labelEn || stat.titleEn, stat.labelKm || stat.titleKm, lang)}
                          </div>
                          <div className="mt-3 h-1 w-full rounded-full bg-slate-100 overflow-hidden">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              whileInView={{ scaleX: 1 }}
                              viewport={{ once: true }}
                              transition={{ duration: 1.1, delay: i * 0.15, ease: [0.22, 1, 0.36, 1] }}
                              className="h-full bg-gradient-to-r from-[#1d6ef5] to-[#facc15] origin-left"
                            />
                          </div>
                        </div>
                      </TiltCard>
                    </Reveal>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );

      case 'mission_vision': {
        const layout = getSectionLayout(sec, { columns: 2, headerAlign: 'center', cardAlign: 'left', justifyCards: 'left' });
        return (
          <section key={sec._id} className="bg-slate-100/80 py-16 border-y border-slate-200/70">
            <div className="max-w-7xl mx-auto px-4">
              <Reveal>
                <div className={`mb-10 max-w-3xl ${layout.headerAlign === 'center' ? 'mx-auto text-center' : layout.headerAlign === 'right' ? 'ml-auto text-right' : 'text-left'}`}>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1d6ef5]">
                    {t(sec.subtitle, lang) || (lang === 'km' ? 'គោលដៅ និងចក្ខុវិស័យ' : 'Our Purpose')}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-1">
                    {t(sec.title, lang)}
                  </h2>
                  {t(sec.description, lang) && (
                    <RichDescription content={t(sec.description, lang)} secStyle={sec.style} className="text-sm text-slate-600 mt-2.5 leading-relaxed" />
                  )}
                </div>
              </Reveal>
              {renderCardGrid(
                layout,
                sec.items || [],
                (item, i) => {
                  const CardIcon = getCardIconComponent(item.icon, i === 0 ? Compass : Target);
                  const iconThemeCls =
                    ICON_THEME_MAP[item.iconTheme] ||
                    (i === 0 ? 'bg-[#0a2558] text-[#facc15]' : 'bg-[#facc15] text-[#0a2558]');
                  return (
                  <Reveal key={i} delay={i * 120} direction={i % 2 === 0 ? 'right' : 'left'} className="h-full flex-1">
                    <TiltCard className="h-full">
                      <div className={`relative overflow-hidden h-full bg-white rounded-3xl border border-slate-200 p-8 shadow-sm hover:shadow-xl hover:border-[#1d6ef5]/40 transition-all duration-300 ${getCardAlignClass(item.textAlign, layout.cardAlign)}`}>
                        <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${i === 0 ? 'from-[#0a2558] to-[#1d6ef5]' : 'from-[#eab308] to-[#facc15]'}`} />
                        {item.icon !== 'none' && (
                          <div className={`w-12 h-12 rounded-2xl ${iconThemeCls} flex items-center justify-center mb-4 shadow-sm ${getCardIconPosClass(item.textAlign, layout.cardAlign)}`}>
                            <CardIcon className="w-6 h-6" />
                          </div>
                        )}
                        <h3
                          style={item.titleColor ? { color: item.titleColor } : undefined}
                          className="text-xl font-extrabold text-[#0a2558]"
                        >
                          {pickBi(item.titleEn, item.titleKm, lang)}
                        </h3>
                        <p
                          style={item.textColor ? { color: item.textColor } : undefined}
                          className="text-slate-600 mt-2.5 text-sm sm:text-base leading-relaxed whitespace-pre-line"
                        >
                          {pickBi(item.textEn ?? item.descEn, item.textKm ?? item.descKm, lang)}
                        </p>
                      </div>
                    </TiltCard>
                  </Reveal>
                  );
                },
                'gap-6'
              )}
              <SectionCtaButton sec={sec} lang={lang} align={layout.headerAlign} />
            </div>
          </section>
        );
      }

      case 'academic_programs': {
        const layout = getSectionLayout(sec, { columns: 4, headerAlign: 'center', cardAlign: 'left', justifyCards: 'left' });
        const programIcons = [Code2, Bot, Cpu, BrainCircuit, GraduationCap];
        return (
          <section key={sec._id} className="bg-white py-16">
            <div className="max-w-7xl mx-auto px-4">
              <div className={`max-w-2xl mb-10 ${layout.headerAlign === 'center' ? 'mx-auto text-center' : layout.headerAlign === 'right' ? 'ml-auto text-right' : 'text-left'}`}>
                <span className="text-xs font-bold uppercase tracking-wider text-[#1d6ef5]">
                  {t(sec.subtitle, lang) || (lang === 'km' ? 'កម្មវិធីសិក្សា STEM និង AI' : 'STEM & AI Learning Programs')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-1">{t(sec.title, lang)}</h2>
                {t(sec.description, lang) && (
                  <RichDescription content={t(sec.description, lang)} secStyle={sec.style} className="text-slate-600 text-sm mt-2 leading-relaxed" />
                )}
              </div>
              {renderCardGrid(
                layout,
                sec.items || [],
                (prog, i) => {
                  const ProgIcon = getCardIconComponent(prog.icon, programIcons[i % programIcons.length]);
                  const iconThemeCls = ICON_THEME_MAP[prog.iconTheme] || 'bg-[#0a2558] text-[#facc15]';
                  return (
                  <Reveal key={i} delay={i * 80} className="h-full flex-1">
                    <Link
                      href={prog.url || '/programs'}
                      className={`group flex flex-col h-full rounded-2xl border border-slate-200 p-6 hover:border-[#1d6ef5] hover:-translate-y-1.5 hover:shadow-xl transition-all duration-300 bg-gradient-to-b from-white to-slate-50/70 ${getCardAlignClass(prog.textAlign, layout.cardAlign)}`}
                    >
                      <div className="flex items-center justify-between mb-5">
                        {prog.icon !== 'none' ? (
                          <div className={`w-11 h-11 rounded-xl ${iconThemeCls} flex items-center justify-center font-bold group-hover:bg-[#1d6ef5] group-hover:text-white group-hover:scale-105 transition-all duration-300`}>
                            <ProgIcon className="w-5 h-5" />
                          </div>
                        ) : (
                          <span />
                        )}
                        <span className="text-xs font-bold text-slate-300 group-hover:text-[#1d6ef5] transition-colors">0{i + 1}</span>
                      </div>
                      <h3
                        style={prog.titleColor ? { color: prog.titleColor } : undefined}
                        className="font-bold text-lg text-[#0a2558] group-hover:text-[#1d6ef5]"
                      >
                        {pickBi(prog.titleEn, prog.titleKm, lang)}
                      </h3>
                      <p
                        style={prog.textColor ? { color: prog.textColor } : undefined}
                        className="text-xs text-slate-600 mt-2 leading-relaxed flex-1 whitespace-pre-line"
                      >
                        {pickBi(prog.descEn, prog.descKm, lang)}
                      </p>
                      <div className="mt-4 pt-2 inline-flex items-center gap-1 text-xs font-bold text-[#1d6ef5] opacity-80 group-hover:opacity-100">
                        {lang === 'km' ? 'មើលលម្អិត' : 'Explore Program'} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </Link>
                  </Reveal>
                  );
                },
                'gap-5'
              )}
              <SectionCtaButton sec={sec} lang={lang} align={layout.headerAlign} />
            </div>
          </section>
        );
      }

      case 'school_facilities':
      case 'why_choose_us': {
        const isFacilities = sec.sectionType === 'school_facilities';
        const layout = getSectionLayout(sec, { columns: 3, headerAlign: 'center', cardAlign: 'left', justifyCards: 'left' });
        return (
          <section
            key={sec._id}
            className={isFacilities ? 'py-16 bg-white' : 'py-16 bg-gradient-to-b from-blue-50/60 to-white border-y border-slate-200/60'}
          >
            <div className="max-w-7xl mx-auto px-4">
              <Reveal>
                <div className={`mb-10 max-w-3xl ${layout.headerAlign === 'center' ? 'mx-auto text-center' : layout.headerAlign === 'right' ? 'ml-auto text-right' : 'text-left'}`}>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1d6ef5]">
                    {t(sec.subtitle, lang) ||
                      (isFacilities
                        ? lang === 'km' ? 'បរិក្ខារសិក្សា' : 'Campus Environment'
                        : t(settings?.schoolName, lang, lang === 'km' ? 'ភាពលេចធ្លោរបស់សាលា' : 'Why Choose Us'))}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-1">
                    {t(sec.title, lang)}
                  </h2>
                  {t(sec.description, lang) && (
                    <RichDescription content={t(sec.description, lang)} secStyle={sec.style} className="text-sm text-slate-600 mt-2.5 leading-relaxed" />
                  )}
                </div>
              </Reveal>
              {renderCardGrid(
                layout,
                sec.items || [],
                (item, i) => {
                  const CardIcon = getCardIconComponent(item.icon, isFacilities ? Building2 : CheckCircle2);
                  const iconThemeCls =
                    ICON_THEME_MAP[item.iconTheme] ||
                    (isFacilities ? 'bg-blue-50 text-[#1d6ef5]' : 'bg-amber-50 text-amber-600');
                  return (
                  <Reveal key={i} delay={i * 90} className="h-full flex-1">
                    <TiltCard className="h-full">
                      <div className={`h-full bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-xl hover:border-[#1d6ef5]/50 transition-all duration-300 ${getCardAlignClass(item.textAlign, layout.cardAlign)}`}>
                        {item.icon !== 'none' && (
                          <div className={`w-11 h-11 rounded-xl ${iconThemeCls} flex items-center justify-center mb-4 ${getCardIconPosClass(item.textAlign, layout.cardAlign)}`}>
                            <CardIcon className="w-5 h-5" />
                          </div>
                        )}
                        <h3
                          style={item.titleColor ? { color: item.titleColor } : undefined}
                          className="font-bold text-[#0a2558] text-base"
                        >
                          {pickBi(item.titleEn, item.titleKm, lang)}
                        </h3>
                        <p
                          style={item.textColor ? { color: item.textColor } : undefined}
                          className="text-sm text-slate-600 mt-1.5 leading-relaxed whitespace-pre-line"
                        >
                          {pickBi(item.descEn, item.descKm, lang)}
                        </p>
                      </div>
                    </TiltCard>
                  </Reveal>
                  );
                },
                'gap-5'
              )}
              <SectionCtaButton sec={sec} lang={lang} align={layout.headerAlign} />
            </div>
          </section>
        );
      }

      case 'latest_news': {
        const layout = getSectionLayout(sec, { columns: 3, headerAlign: 'left', cardAlign: 'left', justifyCards: 'left' });
        const newsCount = layout.columns === 3 ? 3 : layout.columns === 1 ? 3 : 4;
        const newsList = latestNews.slice(0, newsCount);
        return (
          <section key={sec._id} className="bg-slate-100/90 py-16 border-y border-slate-200/70">
            <div className="max-w-7xl mx-auto px-4">
              <div className={`flex flex-wrap items-center justify-between gap-3 mb-8 ${layout.headerAlign === 'center' ? 'flex-col text-center' : ''}`}>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1d6ef5]">
                    {t(sec.subtitle, lang) || (lang === 'km' ? 'បច្ចុប្បន្នភាព' : 'News & Updates')}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-1">{t(sec.title, lang)}</h2>
                  {t(sec.description, lang) && (
                    <RichDescription content={t(sec.description, lang)} secStyle={sec.style} className="text-sm text-slate-600 mt-2 leading-relaxed max-w-2xl" />
                  )}
                </div>
                <Link href={sec.ctaUrl || '/news'} className="text-sm font-bold text-[#1d6ef5] hover:underline">
                  {t(sec.ctaLabel, lang) || (lang === 'km' ? 'មើលទាំងអស់ →' : 'View All →')}
                </Link>
              </div>

              {renderCardGrid(
                layout,
                newsList,
                (item, i) => (
                  <Reveal key={item._id} delay={i * 90} className="h-full flex-1">
                    <Link
                      href={`/news/${item.slug}`}
                      className={`group flex flex-col h-full bg-white rounded-2xl border border-slate-200 overflow-hidden hover:-translate-y-1.5 hover:shadow-xl transition-all duration-300 ${alignTextClass(layout.cardAlign)}`}
                    >
                      {item.featuredImage && (
                        <div className="overflow-hidden h-48 bg-slate-200 shrink-0">
                          <img
                            src={resolveMediaUrl(item.featuredImage)}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                      )}
                      <div className="p-5 flex-1 flex flex-col">
                        <span className="inline-block w-fit px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold uppercase">
                          {item.type}
                        </span>
                        <h3 className="font-bold text-[#0a2558] mt-2.5 line-clamp-2 group-hover:text-[#1d6ef5] transition-colors">
                          {t(item.title, lang)}
                        </h3>
                        <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed flex-1">{t(item.excerpt, lang)}</p>
                      </div>
                    </Link>
                  </Reveal>
                ),
                'gap-6'
              )}
            </div>
          </section>
        );
      }

      case 'upcoming_events': {
        const layout = getSectionLayout(sec, { columns: 2, headerAlign: 'left', cardAlign: 'left', justifyCards: 'left' });
        return (
          <section key={sec._id} className="max-w-7xl mx-auto px-4 py-14">
            <div className={`flex flex-wrap items-center justify-between gap-3 mb-6 ${layout.headerAlign === 'center' ? 'flex-col text-center' : ''}`}>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#1d6ef5]">
                  {t(sec.subtitle, lang) || (lang === 'km' ? 'ប្រតិទិនសាលា' : 'School Calendar')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-1">{t(sec.title, lang)}</h2>
                {t(sec.description, lang) && (
                  <RichDescription content={t(sec.description, lang)} secStyle={sec.style} className="text-sm text-slate-600 mt-2 leading-relaxed max-w-2xl" />
                )}
              </div>
              <Link href={sec.ctaUrl || '/events'} className="text-sm font-bold text-[#1d6ef5] hover:underline">
                {t(sec.ctaLabel, lang) || (lang === 'km' ? 'ព្រឹត្តិការណ៍ទាំងអស់ →' : 'All Events →')}
              </Link>
            </div>
            {renderCardGrid(
              layout,
              upcomingEvents,
              (ev) => (
                <Link
                  key={ev._id}
                  href={`/events/${ev.slug}`}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-5 hover:border-[#1d6ef5] hover:shadow-md transition h-full"
                >
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0a2558] to-[#1d6ef5] text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                    <span className="text-xl font-extrabold leading-none">{new Date(ev.startDate).getDate()}</span>
                    <span className="text-[10px] uppercase tracking-wider text-[#facc15] mt-1">
                      {new Date(ev.startDate).toLocaleString('en', { month: 'short', timeZone: 'Asia/Phnom_Penh' })}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#0a2558] truncate">{t(ev.title, lang)}</h3>
                    <div className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#1d6ef5] shrink-0" />
                      <span className="truncate">{t(ev.location, lang)}</span>
                    </div>
                  </div>
                </Link>
              ),
              'gap-5'
            )}
          </section>
        );
      }

      case 'gallery': {
        const layout = getSectionLayout(sec, { columns: 3, headerAlign: 'left', cardAlign: 'left', justifyCards: 'left' });
        const galleryCount = layout.columns === 3 ? 3 : layout.columns === 1 ? 3 : 4;
        const galleryList = galleries.slice(0, galleryCount);
        return (
          <section key={sec._id} className="max-w-7xl mx-auto px-4 py-12">
            <div className={`flex flex-wrap items-center justify-between gap-3 mb-6 ${layout.headerAlign === 'center' ? 'flex-col text-center' : ''}`}>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#1d6ef5]">
                  {t(sec.subtitle, lang) || (lang === 'km' ? 'បរិយាកាសសាលា' : 'Campus Moments')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-1">{t(sec.title, lang)}</h2>
                {t(sec.description, lang) && (
                  <RichDescription content={t(sec.description, lang)} secStyle={sec.style} className="text-sm text-slate-600 mt-2 leading-relaxed max-w-2xl" />
                )}
              </div>
              <Link href={sec.ctaUrl || '/gallery/photos'} className="text-sm font-bold text-[#1d6ef5] hover:underline">
                {t(sec.ctaLabel, lang) || (lang === 'km' ? 'មើលកម្រងរូបភាព →' : 'Photo Gallery →')}
              </Link>
            </div>
            {renderCardGrid(
              layout,
              galleryList,
              (g) => (
                <Link key={g._id} href="/gallery/photos" className="group relative block rounded-2xl overflow-hidden h-56 bg-slate-200 shadow-sm">
                  {g.coverImage && (
                    <img src={resolveMediaUrl(g.coverImage)} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a2558]/85 via-black/20 to-transparent flex items-end p-5">
                    <span className="text-white font-bold text-sm">{t(g.title, lang)}</span>
                  </div>
                </Link>
              ),
              'gap-5'
            )}
          </section>
        );
      }

      case 'custom_cards': {
        const layout = getSectionLayout(sec, { columns: 3, headerAlign: 'center', cardAlign: 'left', justifyCards: 'center' });
        return (
          <section key={sec._id} className="max-w-7xl mx-auto px-4 py-14">
            <div className={`mb-8 max-w-3xl ${layout.headerAlign === 'center' ? 'mx-auto text-center' : layout.headerAlign === 'right' ? 'ml-auto text-right' : 'text-left'}`}>
              {t(sec.subtitle, lang) && (
                <span className="text-xs font-bold uppercase tracking-wider text-[#1d6ef5]">{t(sec.subtitle, lang)}</span>
              )}
              {t(sec.title, lang) && (
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-1">{t(sec.title, lang)}</h2>
              )}
              {t(sec.description, lang) && (
                <RichDescription content={t(sec.description, lang)} secStyle={sec.style} className="text-sm text-slate-600 mt-2 leading-relaxed" />
              )}
            </div>

            {renderCardGrid(
              layout,
              sec.items || [],
              (item, i) => {
                const badge = pickBi(item.badgeEn, item.badgeKm, lang);
                const titleText = pickBi(item.titleEn, item.titleKm, lang);
                const descText = pickBi(item.descEn, item.descKm, lang);
                const ctaText = pickBi(item.ctaLabelEn, item.ctaLabelKm, lang);
                const CustomIcon = item.icon && item.icon !== 'none' ? CARD_ICON_MAP[item.icon] : null;
                const iconThemeCls = ICON_THEME_MAP[item.iconTheme] || 'bg-blue-50 text-[#1d6ef5]';

                return (
                  <Reveal key={i} delay={i * 80} className="h-full flex-1">
                    <TiltCard className="h-full">
                      <div className={`h-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl hover:border-[#1d6ef5]/50 transition-all duration-300 flex flex-col ${getCardAlignClass(item.textAlign, layout.cardAlign)}`}>
                        {item.imageUrl && (
                          <div className="h-44 bg-slate-100 overflow-hidden">
                            <img src={resolveMediaUrl(item.imageUrl)} alt={titleText || ''} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="p-6 flex-1 flex flex-col">
                          {CustomIcon && (
                            <div className={`w-11 h-11 rounded-xl ${iconThemeCls} flex items-center justify-center mb-3 ${getCardIconPosClass(item.textAlign, layout.cardAlign)}`}>
                              <CustomIcon className="w-5 h-5" />
                            </div>
                          )}
                          {badge && (
                            <span className={`inline-block w-fit px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold mb-2 ${getCardIconPosClass(item.textAlign, layout.cardAlign)}`}>
                              {badge}
                            </span>
                          )}
                          <h3
                            style={item.titleColor ? { color: item.titleColor } : undefined}
                            className="font-bold text-[#0a2558] text-lg"
                          >
                            {titleText}
                          </h3>
                          {descText && (
                            <p
                              style={item.textColor ? { color: item.textColor } : undefined}
                              className="text-sm text-slate-600 mt-2 leading-relaxed flex-1 whitespace-pre-line"
                            >
                              {descText}
                            </p>
                          )}
                          {item.url && (
                            <div className="mt-4 pt-2">
                              <Link
                                href={item.url}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d6ef5] hover:underline"
                              >
                                {ctaText || (lang === 'km' ? 'មើលលម្អិត' : 'Learn More')} <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          )}
                        </div>
                      </div>
                    </TiltCard>
                  </Reveal>
                );
              },
              'gap-6'
            )}

            {sec.ctaUrl && (
              <div className={`mt-8 ${alignTextClass(layout.headerAlign)}`}>
                <Link
                  href={sec.ctaUrl}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0a2558] text-white text-xs font-extrabold hover:bg-[#154296] transition"
                >
                  {t(sec.ctaLabel, lang, 'View More')} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </section>
        );
      }

      case 'testimonials': {
        const layout = getSectionLayout(sec, { headerAlign: 'center' });
        return (
          <section key={sec._id} className="bg-gradient-to-br from-[#0a2558] via-[#154296] to-[#081e47] text-white py-16 overflow-hidden">
            <div className="max-w-7xl mx-auto px-4">
              <Reveal>
                <div className={`max-w-2xl mb-10 ${layout.headerAlign === 'center' ? 'mx-auto text-center' : layout.headerAlign === 'right' ? 'ml-auto text-right' : 'text-left'}`}>
                  {t(sec.subtitle, lang) && (
                    <span className="inline-block px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[#facc15] text-xs font-bold uppercase tracking-wider mb-2">
                      {t(sec.subtitle, lang)}
                    </span>
                  )}
                  <h2 className="text-2xl sm:text-3xl font-extrabold">{t(sec.title, lang)}</h2>
                  {t(sec.description, lang) && (
                    <RichDescription content={t(sec.description, lang)} secStyle={sec.style} className="text-sm text-blue-100/90 mt-2.5 leading-relaxed [&_h3]:text-white" />
                  )}
                </div>
              </Reveal>
              <TestimonialsCarousel items={sec.items || []} lang={lang} />
              <SectionCtaButton sec={sec} lang={lang} align={layout.headerAlign} dark />
            </div>
          </section>
        );
      }

      case 'partners': {
        const layout = getSectionLayout(sec, { headerAlign: 'center' });
        const titleText = t(sec.title, lang);
        const subText = t(sec.subtitle, lang);
        const descText = t(sec.description, lang);
        return (
          <section key={sec._id} className="bg-white border-y border-slate-200/80 py-10">
            <div className="max-w-7xl mx-auto px-4">
              {(titleText || subText || descText) && (
                <Reveal>
                  <div className={`max-w-2xl mb-6 ${layout.headerAlign === 'center' ? 'mx-auto text-center' : layout.headerAlign === 'right' ? 'ml-auto text-right' : 'text-left'}`}>
                    {subText && (
                      <span
                        style={{
                          backgroundColor: 'color-mix(in srgb, var(--brand-secondary, #1d6ef5) 12%, transparent)',
                          color: 'var(--brand-secondary, #1d6ef5)',
                        }}
                        className="inline-block px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2"
                      >
                        {subText}
                      </span>
                    )}
                    {titleText && <h2 className="text-xl sm:text-2xl font-extrabold text-[#0a2558]">{titleText}</h2>}
                    {descText && <RichDescription content={descText} secStyle={sec.style} className="text-sm text-slate-600 mt-2 leading-relaxed" />}
                  </div>
                </Reveal>
              )}
              <PartnersCarousel items={sec.items || []} lang={lang} />
              <SectionCtaButton sec={sec} lang={lang} align={layout.headerAlign} />
            </div>
          </section>
        );
      }

      case 'contact_info': {
        const subText = t(sec.subtitle, lang);
        const descText = t(sec.description, lang);
        const ctaText = t(sec.ctaLabel, lang) || (lang === 'km' ? 'ទំនាក់ទំនងមកយើងខ្ញុំ' : 'Apply Now');
        const ctaHref = sec.ctaUrl || '/contact';
        return (
          <section key={sec._id} className="max-w-7xl mx-auto px-4 py-14">
            <Reveal direction="scale">
              <div className="relative overflow-hidden bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white rounded-3xl p-8 lg:p-10 shadow-xl">
                <div className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute right-28 -bottom-16 w-48 h-48 rounded-full bg-[#facc15]/20 blur-2xl" />

                <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
                  <div className="space-y-4 max-w-2xl">
                    {subText && (
                      <span className="inline-block px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[#facc15] text-xs font-bold uppercase tracking-wider">
                        {subText}
                      </span>
                    )}
                    <h2 className="text-2xl sm:text-3xl font-extrabold">{t(sec.title, lang)}</h2>
                    {descText && <RichDescription content={descText} secStyle={sec.style} className="text-sm text-blue-100/95 leading-relaxed [&_h3]:text-white" />}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      {t(settings?.address, lang) && (
                        <div className="flex items-start gap-2.5 bg-white/10 border border-white/15 rounded-2xl p-3">
                          <MapPin className="w-4 h-4 text-[#facc15] shrink-0 mt-0.5" />
                          <span className="text-xs text-blue-50 leading-relaxed">{t(settings.address, lang)}</span>
                        </div>
                      )}
                      {settings?.phone && (
                        <div className="flex items-center gap-2.5 bg-white/10 border border-white/15 rounded-2xl p-3">
                          <Phone className="w-4 h-4 text-[#facc15] shrink-0" />
                          <span className="text-xs font-semibold text-white">{settings.phone}</span>
                        </div>
                      )}
                      {settings?.email && (
                        <div className="flex items-center gap-2.5 bg-white/10 border border-white/15 rounded-2xl p-3">
                          <Mail className="w-4 h-4 text-[#facc15] shrink-0" />
                          <span className="text-xs font-semibold text-white truncate">{settings.email}</span>
                        </div>
                      )}
                      {t(settings?.workingHours, lang) && (
                        <div className="flex items-center gap-2.5 bg-white/10 border border-white/15 rounded-2xl p-3">
                          <Clock className="w-4 h-4 text-[#facc15] shrink-0" />
                          <span className="text-xs text-blue-50">{t(settings.workingHours, lang)}</span>
                        </div>
                      )}
                    </div>

                    {Array.isArray(sec.items) && sec.items.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        {sec.items.map((item, i) => (
                          <div key={i} className="bg-white/10 border border-white/15 rounded-2xl p-3">
                            <div className="text-xs font-bold text-[#facc15]">
                              {lang === 'km' ? item.titleKm || item.titleEn : item.titleEn || item.titleKm}
                            </div>
                            <div className="text-xs text-blue-100 mt-0.5">
                              {lang === 'km' ? item.descKm || item.descEn : item.descEn || item.descKm}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-4 shrink-0">
                    {sec.imageUrl && (
                      <img
                        src={resolveMediaUrl(sec.imageUrl)}
                        alt={t(sec.title, lang)}
                        loading="lazy"
                        decoding="async"
                        className="w-48 h-28 object-cover rounded-2xl border border-white/25 shadow-md"
                      />
                    )}
                    <div className="flex flex-wrap gap-3">
                      <Link
                        href={ctaHref}
                        className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#facc15] text-[#0a2558] text-sm font-extrabold hover:bg-yellow-300 hover:-translate-y-0.5 shadow-lg transition-all duration-200"
                      >
                        {ctaText} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </Link>
                      <Link
                        href={settings?.headerCtaUrl || '/admissions'}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/25 transition"
                      >
                        {t(settings?.headerCtaLabel, lang, lang === 'km' ? 'ចុះឈ្មោះចូលរៀន' : 'Admissions')}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>
        );
      }

      default:
        return null;
    }
  };

  const hasHeroSection = sections.some((s) => s.sectionType === 'hero_banner');
  const hasActiveHeroBanners = banners.some((b) => b.placement === 'hero');

  return (
    <div>
      {!hasHeroSection && hasActiveHeroBanners && (
        <HeroBannerSlider banners={banners} sec={null} settings={settings} lang={lang} />
      )}
      {sections.map(renderSection)}
    </div>
  );
}
