import { fetchPublicApi } from '@/lib/api';
import { PublicPageHero } from '@/components/public/PublicPageHero';
import { SchoolCalendarClient } from '@/components/public/SchoolCalendarClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Academic & School Calendar',
  description: 'Browse upcoming school events, STEM competitions, showcases, and export dates to your calendar.',
};

export default async function SchoolCalendarPage() {
  const res = await fetchPublicApi('/events?limit=100', { tags: ['cms', 'event'], revalidate: 0 });
  const events = Array.isArray(res?.data) ? res.data : [];

  return (
    <div>
      <PublicPageHero
        maxWidth="max-w-6xl"
        badge={{ en: 'Academic Calendar', km: 'ប្រតិទិនសិក្សា' }}
        title={{ en: 'School Calendar & Upcoming Events', km: 'ប្រតិទិនសាលា និងព្រឹត្តិការណ៍សំខាន់ៗ' }}
        subtitle={{
          en: 'Explore campus events by month and save important dates directly to your phone or Google Calendar.',
          km: 'តាមដានព្រឹត្តិការណ៍សាលាប្រចាំខែ និងទាញយកកាលបរិច្ឆេទសំខាន់ៗដាក់ក្នុងប្រតិទិនទូរស័ព្ទរបស់អ្នក។',
        }}
      />

      <div className="max-w-6xl mx-auto px-4 -mt-6 relative z-10 pb-16">
        <SchoolCalendarClient events={events} />
      </div>
    </div>
  );
}
