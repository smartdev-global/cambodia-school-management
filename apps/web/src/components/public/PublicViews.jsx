'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MapPin, FileDown, ArrowLeft, Award, Search, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { t, resolveMediaUrl } from '@/lib/api';
import { Reveal } from './Motion';
import { ContentBlocksView } from './ContentBlocksView';

function PageBanner({ title, subtitle }) {
  return (
    <section className="bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white py-12">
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
            <Link href="/news" className="inline-block mt-3 text-xs font-bold text-[#6d4aff] hover:underline">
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
  return (
    <div>
      <PageBanner title={lang === 'km' ? 'ព្រឹត្តិការណ៍សាលា' : 'School Events'} />
      <div className="max-w-6xl mx-auto px-4 py-12">
        {events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
            {lang === 'km' ? 'មិនទាន់មានព្រឹត្តិការណ៍នៅឡើយទេ។' : 'No school events scheduled yet.'}
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {events.map((ev, i) => (
            <Reveal key={ev._id} delay={(i % 4) * 80}>
              <Link href={`/events/${ev.slug}`} className="group block h-full bg-white rounded-2xl border border-slate-200 overflow-hidden hover:-translate-y-1.5 hover:shadow-xl transition-all duration-300">
                {ev.coverImage && (
                  <div className="overflow-hidden h-52 bg-slate-100">
                    <img src={resolveMediaUrl(ev.coverImage)} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                )}
                <div className="p-6">
                  <div className="inline-flex items-center gap-2 text-xs text-[#6d4aff] bg-[#6d4aff]/10 px-2.5 py-1 rounded-full font-bold">
                    <Calendar className="w-3.5 h-3.5" /> {new Date(ev.startDate).toLocaleDateString()}
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-3 group-hover:text-[#6d4aff] transition-colors">{t(ev.title, lang)}</h2>
                  <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#17b5c8]" /> {t(ev.location, lang)}
                  </p>
                  <p className="text-sm text-slate-600 mt-3 leading-relaxed">{t(ev.description, lang)}</p>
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
      <Link href="/events" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6d4aff] mb-6 hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> {lang === 'km' ? 'ត្រឡប់ទៅព្រឹត្តិការណ៍' : 'Back to Events'}
      </Link>
      <div className="bg-white rounded-2xl border border-slate-200 p-8 lg:p-12 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6d4aff]/10 text-[#6d4aff]">
            <Calendar className="w-3.5 h-3.5" /> {new Date(event.startDate).toLocaleDateString()}
          </span>
          {event.location && (
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <MapPin className="w-3.5 h-3.5 text-[#17b5c8]" /> {t(event.location, lang)}
            </span>
          )}
        </div>
        <h1 className="text-3xl font-extrabold text-[#1e1348] mt-3">{t(event.title, lang)}</h1>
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
  const [lightbox, setLightbox] = useState(null);
  const [activeAlbum, setActiveAlbum] = useState('all');

  const visibleGalleries = activeAlbum === 'all'
    ? galleries
    : galleries.filter((g) => g._id === activeAlbum);

  return (
    <div>
      <PageBanner
        title={
          mode === 'photo'
            ? lang === 'km' ? 'កម្រងរូបភាពសាលា' : 'Photo Gallery'
            : lang === 'km' ? 'កម្រងវីដេអូសាលា' : 'Video Gallery'
        }
      />
      <div className="max-w-7xl mx-auto px-4 py-12 space-y-8">
        {galleries.length > 1 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveAlbum('all')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                activeAlbum === 'all' ? 'bg-[#1e1348] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {lang === 'km' ? 'ទាំងអស់' : 'All Albums'}
            </button>
            {galleries.map((gal) => (
              <button
                key={gal._id}
                type="button"
                onClick={() => setActiveAlbum(gal._id)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                  activeAlbum === gal._id ? 'bg-[#6d4aff] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {t(gal.title, lang)}
              </button>
            ))}
          </div>
        )}

        {visibleGalleries.map((gal) => (
          <Reveal key={gal._id}>
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-xl font-bold text-[#1e1348] mb-4">{t(gal.title, lang)}</h2>
              <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
                {(gal.items || []).map((item) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35 }}
                    key={item._id}
                    className="break-inside-avoid rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shadow-sm hover:shadow-md transition"
                  >
                    {mode === 'photo' && item.mediaUrl && (
                      <button
                        type="button"
                        onClick={() => setLightbox(item)}
                        className="block w-full overflow-hidden group"
                      >
                        <img
                          src={resolveMediaUrl(item.mediaUrl)}
                          alt={t(item.caption, lang)}
                          className="w-full h-56 object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </button>
                    )}
                    {mode === 'video' && item.videoEmbedUrl && (
                      <iframe
                        src={item.videoEmbedUrl}
                        title={t(item.caption, lang)}
                        className="w-full h-56"
                        allowFullScreen
                      />
                    )}
                    {item.caption && (
                      <div className="p-3 text-xs font-medium text-slate-700">{t(item.caption, lang)}</div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setLightbox(null)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="relative max-w-4xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setLightbox(null)}
                className="absolute -top-10 right-0 text-white hover:text-[#e6f26e] transition"
              >
                <X className="w-6 h-6" />
              </button>
              <img
                src={resolveMediaUrl(lightbox.mediaUrl)}
                alt={t(lightbox.caption, lang)}
                className="w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"
              />
              {lightbox.caption && (
                <p className="text-center text-white text-sm mt-3">{t(lightbox.caption, lang)}</p>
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
  return (
    <div>
      <PageBanner title={lang === 'km' ? 'ឯកសារ និងទម្រង់បែបបទសាលា' : 'School Documents & Forms'} />
      <div className="max-w-5xl mx-auto px-4 py-12">
        <Reveal>
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm">
            {docs.map((d) => (
              <div key={d._id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#6d4aff]/10 text-[#6d4aff] text-[11px] font-bold uppercase">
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
            ))}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
