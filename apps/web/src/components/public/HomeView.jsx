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
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { t, resolveMediaUrl } from '@/lib/api';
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
  if (layout.justifyCards === 'center' || layout.justifyCards === 'right') {
    const justifyCls = layout.justifyCards === 'center' ? 'justify-center' : 'justify-end';
    const itemWidth = flexCardWidthClass(layout.columns);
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
    <div className={`grid items-stretch ${gridColsClass(layout.columns)} ${gapClass}`}>
      {items.map((item, i) => (
        <div key={item?._id || i} className="h-full flex flex-col">
          {renderItem(item, i)}
        </div>
      ))}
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
          <Quote className="w-8 h-8 text-[#e6f26e] mb-4" />
          <p className="text-base sm:text-xl text-slate-100 leading-relaxed font-medium">
            “{lang === 'km' ? current.quoteKm : current.quoteEn}”
          </p>
          <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between gap-4">
            <div>
              <div className="font-bold text-base text-[#e6f26e]">{current.name}</div>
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
                idx === active ? 'w-7 bg-[#e6f26e]' : 'w-2 bg-white/30 hover:bg-white/50'
              }`}
            />
          ))}
        </div>
      )}
    </div>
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
        const heroBanner = banners.find((b) => b.placement === 'hero');
        return (
          <section
            key={sec._id}
            ref={heroRef}
            className="relative bg-gradient-to-br from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white overflow-hidden min-h-[580px] flex flex-col justify-center"
          >
            {heroBanner?.imageUrl && (
              <img
                ref={heroBgRef}
                src={resolveMediaUrl(heroBanner.imageUrl)}
                alt=""
                className="absolute inset-0 w-full h-full object-cover opacity-30 scale-105 will-change-transform"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0a2558]/95 via-[#154296]/80 to-[#1d6ef5]/35" />
            <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#1d6ef5]/25 blur-3xl animate-pulse-glow" />
            <div className="pointer-events-none absolute -bottom-24 left-1/4 w-80 h-80 rounded-full bg-[#facc15]/15 blur-3xl animate-pulse-glow" style={{ animationDelay: '2s' }} />
            <FloatingEducationShapes />
            <div className="relative max-w-7xl mx-auto px-4 pt-16 pb-20 lg:pt-24 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center w-full">
              <div className="lg:col-span-8">
                <span className="hero-stagger inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-[#facc15] text-xs font-bold mb-5 border border-white/20 backdrop-blur-sm">
                  <Sparkles className="w-3.5 h-3.5 text-[#facc15]" />
                  {t(heroBanner?.title || settings?.schoolName, lang)}
                </span>
                <h1 className="hero-stagger text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.12]">
                  {t(sec.title, lang)}
                </h1>
                <p className="hero-stagger mt-5 text-base sm:text-lg text-blue-100/95 leading-relaxed max-w-2xl">
                  {t(sec.subtitle, lang)}
                </p>
                <div className="hero-stagger mt-8 flex flex-wrap gap-3.5">
                  <Link
                    href={sec.ctaUrl || '/admissions'}
                    className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#facc15] text-[#0a2558] font-extrabold text-sm hover:bg-yellow-300 hover:-translate-y-0.5 shadow-lg shadow-black/20 transition-all duration-200"
                  >
                    {t(sec.ctaLabel, lang, 'Discover Our School')} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <Link
                    href="/about"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/20 hover:-translate-y-0.5 text-white font-semibold text-sm border border-white/25 backdrop-blur-sm transition-all duration-200"
                  >
                    {lang === 'km' ? 'ស្វែងយល់អំពីសាលា' : 'Explore Campus'}
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-4 hidden lg:block hero-stagger">
                <TiltCard>
                  <div className="animate-float-slow bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-6 space-y-4 shadow-2xl">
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
                      {(sec.items?.length >= 2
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
              </div>
            </div>
          </section>
        );
      }

      case 'welcome_message': {
        const overlapsHero = idx > 0 && sections[idx - 1]?.sectionType === 'hero_banner';
        const subText = t(sec.subtitle, lang);
        const descText = t(sec.description, lang);
        return (
          <section
            key={sec._id}
            className={`max-w-7xl mx-auto px-4 relative z-10 ${overlapsHero ? '-mt-8' : 'py-10'}`}
          >
            <Reveal>
              <div className="bg-white rounded-3xl border border-slate-200/90 p-7 lg:p-10 shadow-lg shadow-slate-900/5 hover:shadow-xl transition-shadow duration-300 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="max-w-2xl">
                  {subText && (
                    <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-[#1d6ef5] text-xs font-bold uppercase tracking-wider">
                      {subText}
                    </span>
                  )}
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-2">{t(sec.title, lang)}</h2>
                  {descText && <p className="text-slate-600 mt-2.5 leading-relaxed">{descText}</p>}
                </div>
                {sec.ctaUrl && (
                  <Link
                    href={sec.ctaUrl}
                    className="group shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#facc15] text-[#0a2558] text-sm font-extrabold hover:bg-yellow-300 shadow-sm transition"
                  >
                    {t(sec.ctaLabel, lang, 'Read More')} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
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
                  {lang === 'km' ? 'អំពីស្ថាប័ន' : 'About Our School'}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-1">{t(sec.title, lang)}</h2>
                <p className="text-slate-600 mt-3 leading-relaxed">{t(sec.description, lang)}</p>
                {sec.ctaUrl && (
                  <Link href={sec.ctaUrl} className="group inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 rounded-full bg-[#facc15] text-xs font-extrabold text-[#0a2558] hover:bg-yellow-300 transition">
                    {t(sec.ctaLabel, lang, 'Learn More')} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                )}
              </Reveal>
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(sec.items || []).map((stat, i) => (
                  <Reveal key={i} delay={i * 100} direction="up">
                    <TiltCard>
                      <div className="bg-white rounded-2xl p-6 text-center border border-slate-200 shadow-sm hover:border-[#1d6ef5]/60 hover:shadow-lg transition-all duration-300">
                        <div className="text-3xl font-extrabold text-[#0a2558]">
                          <AnimatedCounter value={stat.value} />
                        </div>
                        <div className="text-xs font-medium text-slate-500 mt-1.5">{lang === 'km' ? stat.labelKm : stat.labelEn}</div>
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
          </section>
        );

      case 'mission_vision': {
        const layout = getSectionLayout(sec, { columns: 2, headerAlign: 'center', cardAlign: 'left', justifyCards: 'left' });
        return (
          <section key={sec._id} className="bg-slate-100/80 py-16 border-y border-slate-200/70">
            <div className="max-w-7xl mx-auto px-4">
              <Reveal>
                <h2 className={`text-2xl sm:text-3xl font-extrabold text-[#0a2558] mb-10 ${alignTextClass(layout.headerAlign)}`}>
                  {t(sec.title, lang)}
                </h2>
              </Reveal>
              {renderCardGrid(
                layout,
                sec.items || [],
                (item, i) => (
                  <Reveal key={i} delay={i * 120} direction={i % 2 === 0 ? 'right' : 'left'} className="h-full flex-1">
                    <TiltCard className="h-full">
                      <div className={`h-full bg-white rounded-2xl border border-slate-200 p-8 shadow-sm hover:shadow-xl hover:border-[#1d6ef5]/40 transition-all duration-300 ${alignTextClass(layout.cardAlign)}`}>
                        <div className={`w-11 h-11 rounded-xl bg-[#0a2558] text-[#facc15] flex items-center justify-center mb-4 ${layout.cardAlign === 'center' ? 'mx-auto' : layout.cardAlign === 'right' ? 'ml-auto' : ''}`}>
                          {i === 0 ? <Compass className="w-5 h-5" /> : <Target className="w-5 h-5" />}
                        </div>
                        <h3 className="text-xl font-bold text-[#0a2558]">{lang === 'km' ? item.titleKm : item.titleEn}</h3>
                        <p className="text-slate-600 mt-2.5 text-sm leading-relaxed">{lang === 'km' ? item.textKm : item.textEn}</p>
                      </div>
                    </TiltCard>
                  </Reveal>
                ),
                'gap-6'
              )}
            </div>
          </section>
        );
      }

      case 'academic_programs': {
        const layout = getSectionLayout(sec, { columns: 4, headerAlign: 'center', cardAlign: 'left', justifyCards: 'left' });
        return (
          <section key={sec._id} className="bg-white py-16">
            <div className="max-w-7xl mx-auto px-4">
              <div className={`max-w-2xl mb-10 ${layout.headerAlign === 'center' ? 'mx-auto text-center' : layout.headerAlign === 'right' ? 'ml-auto text-right' : 'text-left'}`}>
                <span className="text-xs font-bold uppercase tracking-wider text-[#1d6ef5]">
                  {lang === 'km' ? 'កម្រិតសិក្សា' : 'Academic Programs'}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-1">{t(sec.title, lang)}</h2>
                <p className="text-slate-600 text-sm mt-2">{t(sec.subtitle, lang)}</p>
              </div>
              {renderCardGrid(
                layout,
                sec.items || [],
                (prog, i) => (
                  <Reveal key={i} delay={i * 80} className="h-full flex-1">
                    <Link
                      href={prog.url || '/programs'}
                      className={`group flex flex-col h-full rounded-2xl border border-slate-200 p-6 hover:border-[#1d6ef5] hover:-translate-y-1.5 hover:shadow-xl transition-all duration-300 bg-gradient-to-b from-white to-slate-50/70 ${alignTextClass(layout.cardAlign)}`}
                    >
                      <div className="flex items-center justify-between mb-5">
                        <div className="w-11 h-11 rounded-xl bg-[#0a2558] text-[#facc15] flex items-center justify-center font-bold group-hover:bg-[#1d6ef5] group-hover:text-white group-hover:scale-105 transition-all duration-300">
                          <GraduationCap className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-slate-300 group-hover:text-[#1d6ef5] transition-colors">0{i + 1}</span>
                      </div>
                      <h3 className="font-bold text-lg text-[#0a2558] group-hover:text-[#1d6ef5]">
                        {lang === 'km' ? prog.titleKm : prog.titleEn}
                      </h3>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed flex-1">
                        {lang === 'km' ? prog.descKm : prog.descEn}
                      </p>
                      <div className="mt-4 pt-2 inline-flex items-center gap-1 text-xs font-bold text-[#1d6ef5] opacity-80 group-hover:opacity-100">
                        {lang === 'km' ? 'មើលលម្អិត' : 'Explore'} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </Link>
                  </Reveal>
                ),
                'gap-5'
              )}
            </div>
          </section>
        );
      }

      case 'school_facilities':
      case 'why_choose_us': {
        const layout = getSectionLayout(sec, { columns: 3, headerAlign: 'left', cardAlign: 'left', justifyCards: 'left' });
        return (
          <section key={sec._id} className="max-w-7xl mx-auto px-4 py-14">
            <Reveal>
              <h2 className={`text-2xl sm:text-3xl font-extrabold text-[#0a2558] mb-8 ${alignTextClass(layout.headerAlign)}`}>
                {t(sec.title, lang)}
              </h2>
            </Reveal>
            {renderCardGrid(
              layout,
              sec.items || [],
              (item, i) => (
                <Reveal key={i} delay={i * 90} className="h-full flex-1">
                  <TiltCard className="h-full">
                    <div className={`h-full bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-xl hover:border-[#1d6ef5]/50 transition-all duration-300 ${alignTextClass(layout.cardAlign)}`}>
                      <div className={`w-10 h-10 rounded-xl bg-blue-50 text-[#1d6ef5] flex items-center justify-center mb-4 ${layout.cardAlign === 'center' ? 'mx-auto' : layout.cardAlign === 'right' ? 'ml-auto' : ''}`}>
                        {sec.sectionType === 'school_facilities' ? <Building2 className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                      </div>
                      <h3 className="font-bold text-[#0a2558] text-base">{lang === 'km' ? item.titleKm : item.titleEn}</h3>
                      <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{lang === 'km' ? item.descKm : item.descEn}</p>
                    </div>
                  </TiltCard>
                </Reveal>
              ),
              'gap-5'
            )}
          </section>
        );
      }

      case 'latest_news': {
        const layout = getSectionLayout(sec, { columns: 3, headerAlign: 'left', cardAlign: 'left', justifyCards: 'left' });
        return (
          <section key={sec._id} className="bg-slate-100/90 py-16 border-y border-slate-200/70">
            <div className="max-w-7xl mx-auto px-4">
              <div className={`flex flex-wrap items-center justify-between gap-3 mb-8 ${layout.headerAlign === 'center' ? 'flex-col text-center' : ''}`}>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1d6ef5]">
                    {lang === 'km' ? 'បច្ចុប្បន្នភាព' : 'News & Updates'}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] mt-1">{t(sec.title, lang)}</h2>
                </div>
                <Link href="/news" className="text-sm font-bold text-[#1d6ef5] hover:underline">
                  {lang === 'km' ? 'មើលទាំងអស់ →' : 'View All →'}
                </Link>
              </div>
              {renderCardGrid(
                layout,
                latestNews.slice(0, 4),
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
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558]">{t(sec.title, lang)}</h2>
              <Link href="/events" className="text-sm font-bold text-[#1d6ef5] hover:underline">
                {lang === 'km' ? 'ព្រឹត្តិការណ៍ទាំងអស់ →' : 'All Events →'}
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
                      {new Date(ev.startDate).toLocaleString('en', { month: 'short' })}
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
        return (
          <section key={sec._id} className="max-w-7xl mx-auto px-4 py-12">
            <div className={`flex flex-wrap items-center justify-between gap-3 mb-6 ${layout.headerAlign === 'center' ? 'flex-col text-center' : ''}`}>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558]">{t(sec.title, lang)}</h2>
              <Link href="/gallery/photos" className="text-sm font-bold text-[#1d6ef5] hover:underline">
                {lang === 'km' ? 'មើលកម្រងរូបភាព →' : 'Photo Gallery →'}
              </Link>
            </div>
            {renderCardGrid(
              layout,
              galleries.slice(0, 4),
              (g) => (
                <Link key={g._id} href="/gallery/photos" className="group relative block rounded-2xl overflow-hidden h-56 bg-slate-200 shadow-sm">
                  {g.coverImage && (
                    <img src={resolveMediaUrl(g.coverImage)} alt="" className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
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
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{t(sec.description, lang)}</p>
              )}
            </div>

            {renderCardGrid(
              layout,
              sec.items || [],
              (item, i) => {
                const badge = lang === 'km' ? item.badgeKm || item.badgeEn : item.badgeEn || item.badgeKm;
                const titleText = lang === 'km' ? item.titleKm || item.titleEn : item.titleEn || item.titleKm;
                const descText = lang === 'km' ? item.descKm || item.descEn : item.descEn || item.descKm;
                const ctaText = lang === 'km' ? item.ctaLabelKm || item.ctaLabelEn : item.ctaLabelEn || item.ctaLabelKm;

                return (
                  <Reveal key={i} delay={i * 80} className="h-full flex-1">
                    <TiltCard className="h-full">
                      <div className={`h-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl hover:border-[#1d6ef5]/50 transition-all duration-300 flex flex-col ${alignTextClass(layout.cardAlign)}`}>
                        {item.imageUrl && (
                          <div className="h-44 bg-slate-100 overflow-hidden">
                            <img src={resolveMediaUrl(item.imageUrl)} alt={titleText || ''} className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="p-6 flex-1 flex flex-col">
                          {badge && (
                            <span className={`inline-block w-fit px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold mb-2 ${layout.cardAlign === 'center' ? 'mx-auto' : layout.cardAlign === 'right' ? 'ml-auto' : ''}`}>
                              {badge}
                            </span>
                          )}
                          <h3 className="font-bold text-[#0a2558] text-lg">{titleText}</h3>
                          {descText && <p className="text-sm text-slate-600 mt-2 leading-relaxed flex-1">{descText}</p>}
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

      case 'testimonials':
        return (
          <section key={sec._id} className="bg-gradient-to-br from-[#0a2558] via-[#154296] to-[#081e47] text-white py-16 overflow-hidden">
            <div className="max-w-7xl mx-auto px-4">
              <Reveal>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-10">{t(sec.title, lang)}</h2>
              </Reveal>
              <TestimonialsCarousel items={sec.items || []} lang={lang} />
            </div>
          </section>
        );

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
                    {descText && <p className="text-sm text-blue-100/95 leading-relaxed">{descText}</p>}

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
                        href="/admissions"
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/25 transition"
                      >
                        {lang === 'km' ? 'ចុះឈ្មោះចូលរៀន' : 'Admissions'}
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

  return <div>{sections.map(renderSection)}</div>;
}
