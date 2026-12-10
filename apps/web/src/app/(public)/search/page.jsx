import { GlobalSearchClient } from '@/components/public/GlobalSearchClient';

export const metadata = {
  title: 'Search Website',
  description: 'Search school programs, news, events, pages, and downloadable documents.',
};

export default async function SearchPage({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp?.q === 'string' ? sp.q : '';
  return (
    <div>
      <section className="bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white py-12">
        <div className="max-w-5xl mx-auto px-4 animate-fade-up">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#facc15] text-xs font-bold uppercase tracking-wider mb-3 border border-white/20">
            Site Search
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Search Our Website</h1>
          <p className="text-slate-200 text-sm sm:text-base mt-2 max-w-2xl">
            Find academic programs, robotics courses, announcements, upcoming events, and school documents.
          </p>
        </div>
      </section>
      <div className="max-w-5xl mx-auto px-4 -mt-6 relative z-10 pb-14">
        <GlobalSearchClient initialQuery={q} />
      </div>
    </div>
  );
}
