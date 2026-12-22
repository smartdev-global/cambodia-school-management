import { GlobalSearchClient } from '@/components/public/GlobalSearchClient';
import { PublicPageHero } from '@/components/public/PublicPageHero';

export const metadata = {
  title: 'Search Website',
  description: 'Search school programs, news, events, pages, and downloadable documents.',
};

export default async function SearchPage({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp?.q === 'string' ? sp.q : '';
  return (
    <div>
      <PublicPageHero
        maxWidth="max-w-5xl"
        compact
        badge={{ en: 'Site Search', km: 'ស្វែងរកលើគេហទំព័រ' }}
        title={{ en: 'Search Our Website', km: 'ស្វែងរកព័ត៌មានលើគេហទំព័រ' }}
        subtitle={{
          en: 'Find academic programs, robotics courses, announcements, upcoming events, and school documents.',
          km: 'ស្វែងរកកម្មវិធីសិក្សា វគ្គរ៉ូបូត ព័ត៌មានថ្មីៗ ព្រឹត្តិការណ៍សាលា និងឯកសារសិក្សានានា។',
        }}
      />
      <div className="max-w-5xl mx-auto px-4 -mt-6 relative z-10 pb-14">
        <GlobalSearchClient initialQuery={q} />
      </div>
    </div>
  );
}
