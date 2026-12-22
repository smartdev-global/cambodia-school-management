'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, FileText, Newspaper, Calendar, FileDown, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { t, getApiBase, resolveMediaUrl, getAttachmentUrl } from '@/lib/api';

export function GlobalSearchClient({ initialQuery = '' }) {
  const { lang } = useLanguage();
  const router = useRouter();
  const isKm = lang === 'km';
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({ pages: [], contents: [], events: [], documents: [] });

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults({ pages: [], contents: [], events: [], documents: [] });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`${getApiBase()}/public/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        const json = await res.json();
        if (res.ok && json?.data) {
          setResults(json.data);
        }
      } catch {
        // ignore aborted or transient network errors while typing
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 260);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleSubmit = (e) => {
    e.preventDefault();
    router.replace(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const totalCount =
    (results.pages?.length || 0) +
    (results.contents?.length || 0) +
    (results.events?.length || 0) +
    (results.documents?.length || 0);

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-md flex items-center gap-3">
        <Search className="w-5 h-5 text-[#1d6ef5] shrink-0" />
        <input
          type="text"
          aria-label={isKm ? 'ស្វែងរកលើគេហទំព័រ' : 'Search school website'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isKm ? 'ស្វែងរកកម្មវិធីសិក្សា ព័ត៌មាន ព្រឹត្តិការណ៍ ឬឯកសារ...' : 'Search programs, pages, news, events, or documents...'}
          autoFocus
          className="flex-1 text-sm sm:text-base outline-none text-slate-800 placeholder:text-slate-400"
        />
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer"
        >
          {isKm ? 'ស្វែងរក' : 'Search'}
        </button>
      </form>

      {query.trim().length < 2 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          {isKm ? 'សូមវាយបញ្ចូលយ៉ាងតិច ២ តួអក្សរ ដើម្បីស្វែងរក។' : 'Type at least 2 characters to search across the school website.'}
        </div>
      ) : loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          {isKm ? 'កំពុងស្វែងរក...' : 'Searching...'}
        </div>
      ) : totalCount === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          {isKm ? 'មិនមានលទ្ធផលត្រូវនឹងពាក្យស្វែងរករបស់អ្នកទេ។' : `No results found for "${query}".`}
        </div>
      ) : (
        <div className="space-y-6">
          {results.pages?.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0a2558] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#1d6ef5]" />
                {isKm ? 'ទំព័រ និងកម្មវិធីសិក្សា' : 'Pages & Programs'} ({results.pages.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {results.pages.map((p) => {
                  const href = p.slug?.startsWith('programs-')
                    ? `/programs/${p.slug.replace(/^programs-/, '')}`
                    : `/${p.slug}`;
                  return (
                    <Link
                      key={p._id}
                      href={href}
                      className="p-4 rounded-xl border border-slate-200 hover:border-[#1d6ef5] hover:bg-blue-50/40 transition flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0a2558] truncate">{t(p.title, lang)}</div>
                        {t(p.excerpt, lang) && <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">{t(p.excerpt, lang)}</div>}
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#1d6ef5] shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {results.contents?.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0a2558] flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-[#1d6ef5]" />
                {isKm ? 'ព័ត៌មាន និងអត្ថបទ' : 'News, Programs & Articles'} ({results.contents.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {results.contents.map((c) => {
                  const href = c.type === 'program' ? `/programs/${c.slug}` : `/news/${c.slug}`;
                  return (
                    <Link
                      key={c._id}
                      href={href}
                      className="p-4 rounded-xl border border-slate-200 hover:border-[#1d6ef5] hover:bg-blue-50/40 transition flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-50 text-[#1d6ef5]">{c.type}</span>
                        <div className="text-sm font-bold text-[#0a2558] truncate mt-1">{t(c.title, lang)}</div>
                        {t(c.excerpt, lang) && <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">{t(c.excerpt, lang)}</div>}
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#1d6ef5] shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {results.events?.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0a2558] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#1d6ef5]" />
                {isKm ? 'ព្រឹត្តិការណ៍' : 'Events'} ({results.events.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {results.events.map((ev) => (
                  <Link
                    key={ev._id}
                    href={`/events/${ev.slug}`}
                    className="p-4 rounded-xl border border-slate-200 hover:border-[#1d6ef5] hover:bg-blue-50/40 transition flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0a2558] truncate">{t(ev.title, lang)}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{t(ev.location, lang)}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#1d6ef5] shrink-0" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.documents?.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0a2558] flex items-center gap-2">
                <FileDown className="w-4 h-4 text-[#1d6ef5]" />
                {isKm ? 'ឯកសារទាញយក' : 'School Documents'} ({results.documents.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {results.documents.map((doc) => (
                  <a
                    key={doc._id}
                    href={resolveMediaUrl(doc.fileUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 rounded-xl border border-slate-200 hover:border-[#1d6ef5] hover:bg-blue-50/40 transition flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0a2558] truncate">{t(doc.title, lang)}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{doc.category || doc.fileName}</div>
                    </div>
                    <FileDown className="w-4 h-4 text-[#1d6ef5] shrink-0" />
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
