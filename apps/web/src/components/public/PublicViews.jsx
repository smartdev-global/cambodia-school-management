'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MapPin, FileDown, ArrowLeft, Award, Search, X, Images, Video, ZoomIn, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { t, resolveMediaUrl, resolveVideoEmbed } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { Reveal } from './Motion';
import { ContentBlocksView } from './ContentBlocksView';

function PageBanner({ title, subtitle }) {
  return (
    <section
      style={{
        background: 'linear-gradient(90deg, var(--brand-primary, #0a2558) 0%, var(--brand-secondary, #1d6ef5) 100%)',
      }}
      className="text-white py-12"
    >
      <div className="max-w-7xl mx-auto px-4 animate-fade-up">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="text-blue-100 text-sm mt-2 max-w-2xl">{subtitle}</p>}
      </div>
    </section>
  );
}

export function TeachersView({ teachers = [] }) {
  const { lang } = useLanguage();
  return (
    <div>
      <PageBanner
        title={lang === 'km' ? 'គណៈគ្រប់គ្រង និងគ្រូបង្រៀន' : 'Teachers & Academic Staff'}
        subtitle={
          lang === 'km'
            ? 'បញ្ជីគ្រូបង្រៀនដែលបានអនុម័តសម្រាប់បង្ហាញជាសាធារណៈ'
            : 'Meet our dedicated educators and school leadership team.'
        }
      />
      <div className="max-w-7xl mx-auto px-4 py-12">
        {teachers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
            {lang === 'km' ? 'មិនទាន់មានទិន្នន័យគ្រូបង្រៀនសម្រាប់បង្ហាញទេ។' : 'No public teacher profiles available yet.'}
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
        {teachers.map((teacher, i) => (
          <Reveal key={teacher._id} delay={(i % 6) * 70} className="h-full">
            <div className="group flex flex-col h-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:-translate-y-1.5 hover:shadow-xl transition-all duration-300">
              {teacher.photoUrl && (
                <div className="h-64 overflow-hidden bg-slate-100 shrink-0">
                  <img src={resolveMediaUrl(teacher.photoUrl)} alt={t(teacher.fullName, lang)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold uppercase">
                  {teacher.department?.replace('_', ' ')}
                </span>
                <h2 className="text-lg font-bold text-[#0a2558] mt-2">{t(teacher.fullName, lang)}</h2>
                <div className="text-sm font-semibold text-[#1d6ef5]">{t(teacher.position, lang)}</div>
                {teacher.qualifications && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
                    <Award className="w-3.5 h-3.5 text-[#facc15]" /> {t(teacher.qualifications, lang)}
                  </div>
                )}
                {teacher.bio && <p className="text-xs text-slate-600 mt-3 leading-relaxed">{t(teacher.bio, lang)}</p>}
              </div>
            </div>
          </Reveal>
        ))}
        </div>
        )}
      </div>
    </div>
  );
}

export function NewsListView({ items = [], categories = [], activeCategory = '', initialSearch = '' }) {
  const { lang } = useLanguage();
  const router = useRouter();
  const [searchText, setSearchText] = useState(initialSearch);

  const handleSearch = (e) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (activeCategory) qs.set('category', activeCategory);
    if (searchText.trim()) qs.set('search', searchText.trim());
    router.push(`/news${qs.toString() ? `?${qs.toString()}` : ''}`);
  };

  return (
    <div>
      <PageBanner
        title={lang === 'km' ? 'ព័ត៌មាន និងសេចក្តីជូនដំណឹង' : 'News & Announcements'}
        subtitle={lang === 'km' ? 'ព័ត៌មានថ្មីៗ និងសកម្មភាពសាលា' : 'Latest campus stories, achievements, and official notices.'}
      />
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap gap-2">
            <Link
              href="/news"
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                !activeCategory ? 'bg-[#0a2558] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {lang === 'km' ? 'ទាំងអស់' : 'All'}
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat._id}
                href={`/news?category=${cat.slug}`}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                  activeCategory === cat.slug ? 'bg-[#1d6ef5] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {t(cat.name, lang)}
              </Link>
            ))}
          </div>

          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={lang === 'km' ? 'ស្វែងរកព័ត៌មាន...' : 'Search news...'}
                className="pl-9 pr-3 py-2 rounded-full border border-slate-300 bg-white text-xs w-56 focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-full bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-semibold transition">
              {lang === 'km' ? 'ស្វែងរក' : 'Search'}
            </button>
          </form>
        </div>

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-sm font-semibold text-slate-700">
              {lang === 'km' ? 'រកមិនឃើញព័ត៌មានដែលត្រូវនឹងការស្វែងរកទេ។' : 'No news or announcements matched your filter.'}
            </p>
            <Link href="/news" className="inline-block mt-3 text-xs font-bold text-[#1d6ef5] hover:underline">
              {lang === 'km' ? 'សម្អាតតម្រង' : 'Clear Filters'}
            </Link>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((item, i) => (
            <Reveal key={item._id} delay={(i % 6) * 70}>
              <Link href={`/news/${item.slug}`} className="group block h-full bg-white rounded-2xl border border-slate-200 overflow-hidden hover:-translate-y-1.5 hover:shadow-xl transition-all duration-300">
                {item.featuredImage && (
                  <div className="h-48 overflow-hidden bg-slate-100">
                    <img src={resolveMediaUrl(item.featuredImage)} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                )}
                <div className="p-5">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold uppercase">
                    {item.type}
                  </span>
                  <h2 className="font-bold text-[#0a2558] mt-2 group-hover:text-[#1d6ef5] transition-colors">{t(item.title, lang)}</h2>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">{t(item.excerpt, lang)}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
        )}
      </div>
    </div>
  );
}

export function NewsDetailView({ item }) {
  const { lang } = useLanguage();
  return (
    <article className="max-w-4xl mx-auto px-4 py-12">
      <Link href="/news" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d6ef5] mb-6 hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> {lang === 'km' ? 'ត្រឡប់ទៅព័ត៌មាន' : 'Back to News'}
      </Link>
      <div className="bg-white rounded-2xl border border-slate-200 p-8 lg:p-12 shadow-sm">
        <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-[#1d6ef5] text-xs font-bold uppercase">{item.type}</span>
        <h1 className="text-3xl font-extrabold text-[#0a2558] mt-3">{t(item.title, lang)}</h1>
        {item.featuredImage && <img src={resolveMediaUrl(item.featuredImage)} alt="" className="w-full h-80 object-cover rounded-xl my-6" />}
        {Array.isArray(item.contentBlocks) && item.contentBlocks.length > 0 ? (
          <div className="mt-6">
            <ContentBlocksView blocks={item.contentBlocks} lang={lang} />
          </div>
        ) : (
          <div className="prose-school mt-6" dangerouslySetInnerHTML={{ __html: t(item.body, lang) }} />
        )}
      </div>
    </article>
  );
}

export function EventsListView({ events = [] }) {
  const { lang } = useLanguage();
  const [query, setQuery] = useState('');
  const filteredEvents = events.filter((ev) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [ev.title?.en, ev.title?.km, ev.location?.en, ev.location?.km, ev.description?.en, ev.description?.km]
      .filter(Boolean)
      .some((v) => v.toLowerCase().includes(q));
  });

  return (
    <div>
      <PageBanner
        title={lang === 'km' ? 'ព្រឹត្តិការណ៍សាលា' : 'School Events'}
        subtitle={lang === 'km' ? 'ស្វែងយល់ពីប្រតិទិន និងព្រឹត្តិការណ៍សំខាន់ៗរបស់សាលា' : 'Stay up to date with competitions, festivals, and school calendar highlights.'}
      />
      <div className="max-w-6xl mx-auto px-4 py-10 space-y-6">
        {events.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-500">
              {filteredEvents.length} {lang === 'km' ? 'ព្រឹត្តិការណ៍' : filteredEvents.length === 1 ? 'event' : 'events'}
            </span>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={lang === 'km' ? 'ស្វែងរកព្រឹត្តិការណ៍...' : 'Search events...'}
                className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
              />
            </div>
          </div>
        )}
        {filteredEvents.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
            {lang === 'km' ? 'មិនទាន់មានព្រឹត្តិការណ៍នៅឡើយទេ។' : 'No school events matched your search.'}
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {filteredEvents.map((ev, i) => (
            <Reveal key={ev._id} delay={(i % 4) * 80} className="h-full">
              <Link href={`/events/${ev.slug}`} className="group flex flex-col h-full bg-white rounded-2xl border border-slate-200 overflow-hidden hover:-translate-y-1.5 hover:shadow-xl transition-all duration-300">
                {ev.coverImage && (
                  <div className="overflow-hidden h-52 bg-slate-100 shrink-0">
                    <img src={resolveMediaUrl(ev.coverImage)} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                )}
                <div className="p-6 flex-1 flex flex-col">
                  <div className="inline-flex w-fit items-center gap-2 text-xs text-[#1d6ef5] bg-blue-50 px-2.5 py-1 rounded-full font-bold">
                    <Calendar className="w-3.5 h-3.5" /> {formatDate(ev.startDate)}
                  </div>
                  <h2 className="text-lg font-bold text-[#0a2558] mt-3 line-clamp-2 group-hover:text-[#1d6ef5] transition-colors">{t(ev.title, lang)}</h2>
                  <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#1d6ef5] shrink-0" /> <span className="truncate">{t(ev.location, lang)}</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">{t(ev.description, lang)}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
        )}
      </div>
    </div>
  );
}

export function EventDetailView({ event }) {
  const { lang } = useLanguage();
  return (
    <article className="max-w-4xl mx-auto px-4 py-12">
      <Link href="/events" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d6ef5] mb-6 hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> {lang === 'km' ? 'ត្រឡប់ទៅព្រឹត្តិការណ៍' : 'Back to Events'}
      </Link>
      <div className="bg-white rounded-2xl border border-slate-200 p-8 lg:p-12 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#1d6ef5]">
            <Calendar className="w-3.5 h-3.5" /> {formatDate(event.startDate)}
          </span>
          {event.location && (
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <MapPin className="w-3.5 h-3.5 text-[#1d6ef5]" /> {t(event.location, lang)}
            </span>
          )}
        </div>
        <h1 className="text-3xl font-extrabold text-[#0a2558] mt-3">{t(event.title, lang)}</h1>
        {event.coverImage && <img src={resolveMediaUrl(event.coverImage)} alt="" className="w-full h-80 object-cover rounded-xl my-6" />}
        {Array.isArray(event.contentBlocks) && event.contentBlocks.length > 0 ? (
          <div className="mt-6">
            <ContentBlocksView blocks={event.contentBlocks} lang={lang} />
          </div>
        ) : event.body?.en || event.body?.km ? (
          <div className="prose-school mt-6" dangerouslySetInnerHTML={{ __html: t(event.body, lang) }} />
        ) : (
          <p className="text-base text-slate-700 leading-relaxed mt-6">{t(event.description, lang)}</p>
        )}
      </div>
    </article>
  );
}

export function GalleryView({ galleries = [], mode = 'photo' }) {
  const { lang } = useLanguage();
  const [lightboxState, setLightboxState] = useState(null); // { items, index }
  const [activeAlbum, setActiveAlbum] = useState('all');

  const visibleGalleries = activeAlbum === 'all'
    ? galleries
    : galleries.filter((g) => g._id === activeAlbum);

  const activeLightboxItem = lightboxState ? lightboxState.items[lightboxState.index] : null;

  useEffect(() => {
    if (!lightboxState) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxState(null);
      if (e.key === 'ArrowRight') {
        setLightboxState((prev) => prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null);
      }
      if (e.key === 'ArrowLeft') {
        setLightboxState((prev) => prev ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length } : null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxState]);

  return (
    <div className="bg-slate-50/70 min-h-[70vh]">
      <PageBanner
        title={
          mode === 'photo'
            ? lang === 'km' ? 'កម្រងរូបភាពសាលា' : 'Photo Gallery'
            : lang === 'km' ? 'កម្រងវីដេអូសាលា' : 'Video Gallery'
        }
        subtitle={
          mode === 'photo'
            ? lang === 'km'
              ? 'ស្វែងយល់ពីសកម្មភាពសិក្សា ព្រឹត្តិការណ៍ និងបរិយាកាសសាលា'
              : 'Explore campus life, robotics showcases, cultural events, and student achievements.'
            : lang === 'km'
              ? 'ទស្សនាវីដេអូសកម្មភាព និងព្រឹត្តិការណ៍សំខាន់ៗរបស់សាលា'
              : 'Watch highlights from school events, student projects, and campus activities.'
        }
      />
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
        {galleries.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveAlbum('all')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition shadow-sm ${
                activeAlbum === 'all'
                  ? 'bg-[#0a2558] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#1d6ef5]/40 hover:text-[#1d6ef5]'
              }`}
            >
              {lang === 'km' ? 'ទាំងអស់' : 'All Albums'}
            </button>
            {galleries.map((gal) => (
              <button
                key={gal._id}
                type="button"
                onClick={() => setActiveAlbum(gal._id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition shadow-sm ${
                  activeAlbum === gal._id
                    ? 'bg-[#1d6ef5] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-[#1d6ef5]/40 hover:text-[#1d6ef5]'
                }`}
              >
                {t(gal.title, lang)}
              </button>
            ))}
          </div>
        )}

        {visibleGalleries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1d6ef5] flex items-center justify-center mx-auto mb-3">
              {mode === 'photo' ? <Images className="w-6 h-6" /> : <Video className="w-6 h-6" />}
            </div>
            <p className="text-sm font-semibold text-slate-600">
              {lang === 'km' ? 'មិនទាន់មានទិន្នន័យនៅឡើយទេ' : 'No gallery items published yet.'}
            </p>
          </div>
        ) : (
          visibleGalleries.map((gal) => {
            const items = gal.items || [];

            return (
              <Reveal key={gal._id}>
                <section className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-100">
                    <div className="flex items-start gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0a2558] to-[#1d6ef5] text-white flex items-center justify-center shrink-0 shadow-sm">
                        {mode === 'photo' ? <Images className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                      </div>
                      <div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0a2558] tracking-tight">
                          {t(gal.title, lang)}
                        </h2>
                        {gal.description && t(gal.description, lang) && (
                          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
                            {t(gal.description, lang)}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-50 text-[#1d6ef5] text-xs font-bold">
                      {items.length}{' '}
                      {mode === 'photo'
                        ? lang === 'km' ? 'រូបភាព' : items.length === 1 ? 'Photo' : 'Photos'
                        : lang === 'km' ? 'វីដេអូ' : items.length === 1 ? 'Video' : 'Videos'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {items.map((item, idx) => (
                      <motion.div
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.25) }}
                        key={item._id || idx}
                        className="group flex flex-col rounded-2xl overflow-hidden border border-slate-200/90 bg-white shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                      >
                        {mode === 'photo' && item.mediaUrl && (
                          <button
                            type="button"
                            onClick={() => setLightboxState({ items, index: idx })}
                            className="relative block w-full aspect-[16/10] overflow-hidden bg-slate-100 cursor-pointer"
                          >
                            <img
                              src={resolveMediaUrl(item.mediaUrl)}
                              alt={t(item.caption, lang) || t(gal.title, lang)}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0a2558]/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-[#0a2558] text-[11px] font-bold shadow-md opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                              <ZoomIn className="w-3.5 h-3.5 text-[#1d6ef5]" />
                              {lang === 'km' ? 'មើលរូប' : 'View'}
                            </span>
                          </button>
                        )}
                        {mode === 'video' && item.videoEmbedUrl && (() => {
                          const embed = resolveVideoEmbed(item.videoEmbedUrl);
                          return (
                            <div className="relative w-full aspect-video bg-black overflow-hidden">
                              {embed.kind === 'video' ? (
                                <video src={embed.src} controls className="w-full h-full object-cover" />
                              ) : (
                                <iframe
                                  src={embed.src}
                                  title={t(item.caption, lang) || t(gal.title, lang)}
                                  className="w-full h-full"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                />
                              )}
                            </div>
                          );
                        })()}
                        {item.caption && (t(item.caption, lang) || '').trim() && (
                          <div className="px-4 py-3.5 border-t border-slate-100 bg-white flex-1 flex items-center justify-between gap-2">
                            <p className="text-xs sm:text-sm font-semibold text-[#0a2558] line-clamp-2">
                              {t(item.caption, lang)}
                            </p>
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </section>
              </Reveal>
            );
          })
        )}
      </div>

      <AnimatePresence>
        {activeLightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-[#050d1f]/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLightboxState(null)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="relative max-w-5xl w-full flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex items-center justify-between text-white/80 text-xs font-semibold mb-3 px-1">
                <span>
                  {lightboxState.index + 1} / {lightboxState.items.length}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxState(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  {lang === 'km' ? 'បិទ' : 'Close'}
                </button>
              </div>

              <div className="relative w-full flex items-center justify-center">
                {lightboxState.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState((prev) => ({
                        ...prev,
                        index: (prev.index - 1 + prev.items.length) % prev.items.length,
                      }))
                    }
                    className="absolute left-2 sm:left-4 z-10 w-10 h-10 rounded-full bg-black/50 hover:bg-[#1d6ef5] text-white flex items-center justify-center transition shadow-lg cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                <img
                  src={resolveMediaUrl(activeLightboxItem.mediaUrl)}
                  alt={t(activeLightboxItem.caption, lang)}
                  className="w-full max-h-[78vh] object-contain rounded-2xl shadow-2xl bg-black/40"
                />

                {lightboxState.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState((prev) => ({
                        ...prev,
                        index: (prev.index + 1) % prev.items.length,
                      }))
                    }
                    className="absolute right-2 sm:right-4 z-10 w-10 h-10 rounded-full bg-black/50 hover:bg-[#1d6ef5] text-white flex items-center justify-center transition shadow-lg cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </div>

              {activeLightboxItem.caption && (
                <p className="text-center text-white text-sm font-medium mt-4 bg-white/10 backdrop-blur-sm px-5 py-2 rounded-full">
                  {t(activeLightboxItem.caption, lang)}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function DocumentsView({ docs = [] }) {
  const { lang } = useLanguage();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const categories = Array.from(new Set(docs.map((d) => d.category).filter(Boolean)));
  const filteredDocs = docs.filter((d) => {
    if (category !== 'all' && d.category !== category) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [d.title?.en, d.title?.km, d.description?.en, d.description?.km, d.category]
      .filter(Boolean)
      .some((v) => v.toLowerCase().includes(q));
  });

  return (
    <div>
      <PageBanner
        title={lang === 'km' ? 'ឯកសារ និងទម្រង់បែបបទសាលា' : 'School Documents & Forms'}
        subtitle={lang === 'km' ? 'ទាញយកសៀវភៅណែនាំ ប្រតិទិនសិក្សា និងទម្រង់បែបបទផ្សេងៗ' : 'Download official school handbooks, calendars, policies, and admission forms.'}
      />
      <div className="max-w-5xl mx-auto px-4 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                category === 'all' ? 'bg-[#0a2558] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {lang === 'km' ? 'ទាំងអស់' : 'All'}
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase transition cursor-pointer ${
                  category === cat ? 'bg-[#1d6ef5] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'km' ? 'ស្វែងរកឯកសារ...' : 'Search documents...'}
              className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
            />
          </div>
        </div>

        <Reveal>
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm">
            {filteredDocs.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                {lang === 'km' ? 'រកមិនឃើញឯកសារដែលត្រូវនឹងការស្វែងរកទេ។' : 'No documents matched your filter.'}
              </div>
            ) : (
              filteredDocs.map((d) => (
                <div key={d._id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold uppercase">
                      {d.category}
                    </span>
                    <h2 className="font-bold text-slate-900 mt-1.5">{t(d.title, lang)}</h2>
                    <p className="text-xs text-slate-500 mt-1">{t(d.description, lang)}</p>
                  </div>
                  <a
                    href={resolveMediaUrl(d.fileUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-semibold transition"
                  >
                  <FileDown className="w-4 h-4" /> {lang === 'km' ? 'ទាញយក' : 'Download'}
                  </a>
                </div>
              ))
            )}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
