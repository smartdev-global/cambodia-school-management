'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MapPin, FileDown, Eye, ArrowLeft, Award, Search, X, Images, Video, ZoomIn, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { t, getApiBase, resolveMediaUrl, resolveVideoEmbed, stripDangerousHtml, getAttachmentUrl } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { Reveal } from './Motion';
import { ContentBlocksView } from './ContentBlocksView';
import { useMenuBanner, PageBreadcrumb } from './PublicShell';
import { FilePreviewModal } from '@/components/shared/FilePreviewModal';

function PageBanner({ title, subtitle, backgroundImage = '' }) {
  const resolvedBanner = useMenuBanner(backgroundImage);
  const bgUrl = resolvedBanner ? resolveMediaUrl(resolvedBanner) : '';
  return (
    <section
      style={
        bgUrl
          ? {
              backgroundImage: `linear-gradient(120deg, rgba(10, 37, 88, 0.84) 0%, rgba(21, 66, 150, 0.72) 100%), url("${bgUrl}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : {
              background: 'linear-gradient(90deg, var(--brand-primary, #0a2558) 0%, var(--brand-secondary, #1d6ef5) 100%)',
            }
      }
      className="text-white py-12"
    >
      <div className="max-w-7xl mx-auto px-4 animate-fade-up">
        <PageBreadcrumb currentTitle={title} />
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="text-blue-100 text-sm mt-2 max-w-2xl">{subtitle}</p>}
      </div>
    </section>
  );
}

export function TeachersView({ teachers = [], seo = null }) {
  const { lang } = useLanguage();
  const [selectedIdx, setSelectedIdx] = useState(null);
  const activeTeacher = selectedIdx !== null ? teachers[selectedIdx] || null : null;

  useEffect(() => {
    if (selectedIdx === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedIdx(null);
      else if (e.key === 'ArrowRight' && teachers.length > 1) {
        setSelectedIdx((prev) => (prev === null ? null : (prev + 1) % teachers.length));
      } else if (e.key === 'ArrowLeft' && teachers.length > 1) {
        setSelectedIdx((prev) => (prev === null ? null : (prev - 1 + teachers.length) % teachers.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedIdx, teachers.length]);

  return (
    <div>
      <PageBanner
        title={t(seo?.metaTitle, lang, lang === 'km' ? 'គណៈគ្រប់គ្រង និងគ្រូបង្រៀន' : 'Teachers & Academic Staff')}
        subtitle={t(
          seo?.metaDescription,
          lang,
          lang === 'km'
            ? 'បញ្ជីគ្រូបង្រៀនដែលបានអនុម័តសម្រាប់បង្ហាញជាសាធារណៈ'
            : 'Meet our dedicated educators and school leadership team.'
        )}
        backgroundImage={seo?.ogImage || ''}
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
            <button
              type="button"
              onClick={() => setSelectedIdx(i)}
              className="group w-full text-left flex flex-col h-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:-translate-y-1.5 hover:shadow-xl hover:border-[#1d6ef5]/50 transition-all duration-300 cursor-pointer"
            >
              {teacher.photoUrl && (
                <div className="h-64 w-full overflow-hidden bg-slate-100 shrink-0">
                  <img src={resolveMediaUrl(teacher.photoUrl)} alt={t(teacher.fullName, lang)} loading="lazy" decoding="async" className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500" />
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col items-start w-full">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-[#1d6ef5] text-[11px] font-bold uppercase tracking-wider">
                  {teacher.department?.replace(/_/g, ' ')}
                </span>
                <h2 className="text-lg font-bold text-[#0a2558] mt-2 group-hover:text-[#1d6ef5] transition-colors">{t(teacher.fullName, lang)}</h2>
                <div className="text-sm font-semibold text-[#1d6ef5]">{t(teacher.position, lang)}</div>
                {teacher.qualifications && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
                    <Award className="w-3.5 h-3.5 text-[#facc15] shrink-0" /> {t(teacher.qualifications, lang)}
                  </div>
                )}
                {teacher.bio && <p className="text-xs text-slate-600 mt-3 leading-relaxed line-clamp-3 flex-1">{t(teacher.bio, lang)}</p>}
                <div className="mt-4 pt-3 border-t border-slate-100 w-full flex items-center justify-between text-xs font-bold text-[#1d6ef5]">
                  <span>{lang === 'km' ? 'មើលព័ត៌មានលម្អិត' : 'View Details'}</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </button>
          </Reveal>
        ))}
        </div>
        )}
      </div>

      {/* Teacher Profile Detail Modal */}
      <AnimatePresence>
        {activeTeacher && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedIdx(null)}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative"
            >
              <button
                type="button"
                onClick={() => setSelectedIdx(null)}
                aria-label="Close teacher profile"
                className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-700 shadow-md border border-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-12">
                {activeTeacher.photoUrl && (
                  <div className="sm:col-span-5 bg-slate-100 min-h-[260px] sm:min-h-[340px]">
                    <img
                      src={resolveMediaUrl(activeTeacher.photoUrl)}
                      alt={t(activeTeacher.fullName, lang)}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                )}
                <div className={`${activeTeacher.photoUrl ? 'sm:col-span-7' : 'sm:col-span-12'} p-6 sm:p-8 flex flex-col justify-between gap-5`}>
                  <div className="space-y-3">
                    {activeTeacher.department && (
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-[#1d6ef5] text-[11px] font-bold uppercase tracking-wider">
                        {activeTeacher.department.replace(/_/g, ' ')}
                      </span>
                    )}
                    <div>
                      <h2 className="text-2xl font-extrabold text-[#0a2558] leading-tight">
                        {t(activeTeacher.fullName, lang)}
                      </h2>
                      {lang === 'en' && activeTeacher.fullName?.km && activeTeacher.fullName.km !== activeTeacher.fullName.en && (
                        <div className="text-sm font-semibold text-slate-500 font-khmer mt-0.5">
                          {activeTeacher.fullName.km}
                        </div>
                      )}
                      {lang === 'km' && activeTeacher.fullName?.en && activeTeacher.fullName.en !== activeTeacher.fullName.km && (
                        <div className="text-sm font-semibold text-slate-500 mt-0.5">
                          {activeTeacher.fullName.en}
                        </div>
                      )}
                      <div className="text-sm font-bold text-[#1d6ef5] mt-1">
                        {t(activeTeacher.position, lang)}
                      </div>
                    </div>

                    {activeTeacher.qualifications && (
                      <div className="rounded-xl bg-amber-50/70 border border-amber-200/70 px-3.5 py-2.5 flex items-start gap-2 text-xs text-slate-700">
                        <Award className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <span>{t(activeTeacher.qualifications, lang)}</span>
                      </div>
                    )}

                    {activeTeacher.bio && (
                      <div className="pt-1">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
                          {lang === 'km' ? 'ប្រវត្តិសង្ខេប' : 'Biography'}
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                          {t(activeTeacher.bio, lang)}
                        </p>
                      </div>
                    )}
                  </div>

                  {teachers.length > 1 && (
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedIdx((prev) => (prev - 1 + teachers.length) % teachers.length)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" /> {lang === 'km' ? 'មុន' : 'Previous'}
                      </button>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {selectedIdx + 1} / {teachers.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedIdx((prev) => (prev + 1) % teachers.length)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        {lang === 'km' ? 'បន្ទាប់' : 'Next'} <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function NewsListView({ items = [], categories = [], activeCategory = '', initialSearch = '', seo = null }) {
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
        title={t(seo?.metaTitle, lang, lang === 'km' ? 'ព័ត៌មាន និងសេចក្តីជូនដំណឹង' : 'News & Announcements')}
        subtitle={t(seo?.metaDescription, lang, lang === 'km' ? 'ព័ត៌មានថ្មីៗ និងសកម្មភាពសាលា' : 'Latest campus stories, achievements, and official notices.')}
        backgroundImage={seo?.ogImage || ''}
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
                    <img src={resolveMediaUrl(item.featuredImage)} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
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
  const isProgram = item.type === 'program';
  const backHref = isProgram ? '/' : '/news';
  const backLabel = isProgram
    ? (lang === 'km' ? 'ត្រឡប់ទៅទំព័រដើម' : 'Back to Home')
    : (lang === 'km' ? 'ត្រឡប់ទៅព័ត៌មាន' : 'Back to News');

  return (
    <article className="max-w-4xl mx-auto px-4 py-12">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <nav className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-[#1d6ef5]">{lang === 'km' ? 'ទំព័រដើម' : 'Home'}</Link>
          <span>/</span>
          <Link href={backHref} className="hover:text-[#1d6ef5] capitalize">
            {isProgram ? (lang === 'km' ? 'កម្មវិធីសិក្សា' : 'Programs') : (lang === 'km' ? 'ព័ត៌មាន' : 'News')}
          </Link>
          <span>/</span>
          <span className="text-slate-700 font-semibold truncate max-w-[220px]">{t(item.title, lang)}</span>
        </nav>
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d6ef5] hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> {backLabel}
        </Link>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 p-8 lg:p-12 shadow-sm">
        <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-[#1d6ef5] text-xs font-bold uppercase">{item.type}</span>
        <h1 className="text-3xl font-extrabold text-[#0a2558] mt-3">{t(item.title, lang)}</h1>
        {item.featuredImage && <img src={resolveMediaUrl(item.featuredImage)} alt="" className="w-full h-80 object-cover rounded-xl my-6" />}
        {Array.isArray(item.contentBlocks) && item.contentBlocks.length > 0 ? (
          <div className="mt-6">
            <ContentBlocksView blocks={item.contentBlocks} lang={lang} />
          </div>
        ) : (
          <div className="prose-school mt-6" dangerouslySetInnerHTML={{ __html: stripDangerousHtml(t(item.body, lang)) }} />
        )}
      </div>
    </article>
  );
}

export function EventsListView({ events = [], seo = null }) {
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
        title={t(seo?.metaTitle, lang, lang === 'km' ? 'ព្រឹត្តិការណ៍សាលា' : 'School Events')}
        subtitle={t(seo?.metaDescription, lang, lang === 'km' ? 'ស្វែងយល់ពីប្រតិទិន និងព្រឹត្តិការណ៍សំខាន់ៗរបស់សាលា' : 'Stay up to date with competitions, festivals, and school calendar highlights.')}
        backgroundImage={seo?.ogImage || ''}
      />
      <div className="max-w-6xl mx-auto px-4 py-10 space-y-6">
        {events.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-500">
              {filteredEvents.length} {lang === 'km' ? 'ព្រឹត្តិការណ៍' : filteredEvents.length === 1 ? 'event' : 'events'}
            </span>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <Link
                href="/calendar"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0a2558] transition"
              >
                <Calendar className="w-3.5 h-3.5 text-[#1d6ef5]" />
                {lang === 'km' ? 'មើលជាប្រតិទិន' : 'Calendar View'}
              </Link>
              <div className="relative flex-1 sm:w-64">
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
                    <img src={resolveMediaUrl(ev.coverImage)} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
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
  const { toast } = useToast();
  const [showRsvp, setShowRsvp] = useState(false);
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpDone, setRsvpDone] = useState(false);
  const [rsvpForm, setRsvpForm] = useState({ fullName: '', phone: '', email: '', notes: '' });

  const submitRsvp = async (e) => {
    e.preventDefault();
    setRsvpSubmitting(true);
    try {
      const res = await fetch(`${getApiBase()}/public/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'custom',
          fullName: rsvpForm.fullName,
          phone: rsvpForm.phone,
          email: rsvpForm.email,
          subject: `Event RSVP: ${event.title?.en || event.title?.km || event.slug}`,
          message: rsvpForm.notes || `RSVP registration for event "${event.title?.en || event.slug}"`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Registration failed');
      setRsvpDone(true);
      toast.success(lang === 'km' ? 'បានចុះឈ្មោះចូលរួមព្រឹត្តិការណ៍ដោយជោគជ័យ!' : 'Event registration submitted!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRsvpSubmitting(false);
    }
  };

  return (
    <article className="max-w-4xl mx-auto px-4 py-12">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <nav className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-[#1d6ef5]">{lang === 'km' ? 'ទំព័រដើម' : 'Home'}</Link>
          <span>/</span>
          <Link href="/events" className="hover:text-[#1d6ef5]">{lang === 'km' ? 'ព្រឹត្តិការណ៍' : 'Events'}</Link>
          <span>/</span>
          <span className="text-slate-700 font-semibold truncate max-w-[220px]">{t(event.title, lang)}</span>
        </nav>
        <Link href="/events" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d6ef5] hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> {lang === 'km' ? 'ត្រឡប់ទៅព្រឹត្តិការណ៍' : 'Back to Events'}
        </Link>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 p-8 lg:p-12 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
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
          <button
            type="button"
            onClick={() => setShowRsvp((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            {lang === 'km' ? 'ចុះឈ្មោះចូលរួម (RSVP)' : 'Register / RSVP'}
          </button>
        </div>

        {showRsvp && (
          <div className="mt-5 p-5 rounded-2xl bg-slate-50 border border-slate-200">
            {rsvpDone ? (
              <p className="text-sm font-bold text-emerald-700">
                {lang === 'km' ? 'សូមអរគុណ! ការចុះឈ្មោះរបស់អ្នកត្រូវបានកត់ត្រា។' : 'Thank you! Your event registration has been recorded.'}
              </p>
            ) : (
              <form onSubmit={submitRsvp} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  type="text"
                  placeholder={lang === 'km' ? 'ឈ្មោះពេញ *' : 'Full Name *'}
                  value={rsvpForm.fullName}
                  onChange={(e) => setRsvpForm({ ...rsvpForm, fullName: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  type="tel"
                  inputMode="tel"
                  maxLength={13}
                  placeholder={lang === 'km' ? 'លេខទូរស័ព្ទ (012...) *' : 'Phone Number (012...) *'}
                  value={rsvpForm.phone}
                  onChange={(e) => setRsvpForm({ ...rsvpForm, phone: e.target.value.replace(/[^\d+]/g, '').slice(0, e.target.value.trim().startsWith('+') ? 13 : 10) })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  placeholder={lang === 'km' ? 'អ៊ីមែល (ប្រសិនបើមាន)' : 'Email (Optional)'}
                  value={rsvpForm.email}
                  onChange={(e) => setRsvpForm({ ...rsvpForm, email: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder={lang === 'km' ? 'ចំនួនអ្នកចូលរួម ឬកំណត់ចំណាំ' : 'Attendees / Notes'}
                  value={rsvpForm.notes}
                  onChange={(e) => setRsvpForm({ ...rsvpForm, notes: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={rsvpSubmitting}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {rsvpSubmitting ? '...' : (lang === 'km' ? 'បញ្ជាក់ការចុះឈ្មោះ' : 'Confirm Registration')}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
        <h1 className="text-3xl font-extrabold text-[#0a2558] mt-3">{t(event.title, lang)}</h1>
        {event.coverImage && <img src={resolveMediaUrl(event.coverImage)} alt="" className="w-full h-80 object-cover rounded-xl my-6" />}
        {Array.isArray(event.contentBlocks) && event.contentBlocks.length > 0 ? (
          <div className="mt-6">
            <ContentBlocksView blocks={event.contentBlocks} lang={lang} />
          </div>
        ) : event.body?.en || event.body?.km ? (
          <div className="prose-school mt-6" dangerouslySetInnerHTML={{ __html: stripDangerousHtml(t(event.body, lang)) }} />
        ) : (
          <p className="text-base text-slate-700 leading-relaxed mt-6">{t(event.description, lang)}</p>
        )}
      </div>
    </article>
  );
}

export function GalleryView({ galleries = [], mode = 'photo', seo = null }) {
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
        title={t(
          seo?.metaTitle,
          lang,
          mode === 'photo'
            ? lang === 'km' ? 'កម្រងរូបភាពសាលា' : 'Photo Gallery'
            : lang === 'km' ? 'កម្រងវីដេអូសាលា' : 'Video Gallery'
        )}
        subtitle={t(
          seo?.metaDescription,
          lang,
          mode === 'photo'
            ? lang === 'km'
              ? 'ស្វែងយល់ពីសកម្មភាពសិក្សា ព្រឹត្តិការណ៍ និងបរិយាកាសសាលា'
              : 'Explore campus life, robotics showcases, cultural events, and student achievements.'
            : lang === 'km'
              ? 'ទស្សនាវីដេអូសកម្មភាព និងព្រឹត្តិការណ៍សំខាន់ៗរបស់សាលា'
              : 'Watch highlights from school events, student projects, and campus activities.'
        )}
        backgroundImage={seo?.ogImage || ''}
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
                              loading="lazy"
                              decoding="async"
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

export function DocumentsView({ docs = [], seo = null }) {
  const { lang } = useLanguage();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [previewDoc, setPreviewDoc] = useState(null);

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
        title={t(seo?.metaTitle, lang, lang === 'km' ? 'ឯកសារ និងទម្រង់បែបបទសាលា' : 'School Documents & Forms')}
        subtitle={t(seo?.metaDescription, lang, lang === 'km' ? 'ទាញយកសៀវភៅណែនាំ ប្រតិទិនសិក្សា និងទម្រង់បែបបទផ្សេងៗ' : 'Download official school handbooks, calendars, policies, and admission forms.')}
        backgroundImage={seo?.ogImage || ''}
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
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          url: d.fileUrl,
                          name: t(d.title, lang) || d.fileName || 'document.pdf',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
                    >
                      <Eye className="w-4 h-4 text-[#1d6ef5]" /> {lang === 'km' ? 'មើល' : 'View'}
                    </button>
                    <a
                      href={getAttachmentUrl(d.fileUrl, t(d.title, lang) || 'document.pdf', true)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-semibold transition"
                    >
                      <FileDown className="w-4 h-4" /> {lang === 'km' ? 'ទាញយក' : 'Download'}
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </Reveal>
      </div>
      <FilePreviewModal file={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
