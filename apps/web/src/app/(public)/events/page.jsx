import { fetchPublicApi } from '@/lib/api';
import { buildSeoMetadata, getPublicSeoRecord } from '@/lib/seo';
import { EventsListView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildSeoMetadata('events', 'School Events', 'Upcoming school events, showcases, and activities.');
}

export default async function EventsPage() {
  const [res, seo] = await Promise.all([
    fetchPublicApi('/events', { tags: ['cms', 'event'], revalidate: 30 }),
    getPublicSeoRecord('events'),
  ]);
  return <EventsListView events={res?.data || []} seo={seo} />;
}
