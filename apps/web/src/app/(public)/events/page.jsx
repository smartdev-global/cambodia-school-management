import { fetchPublicApi } from '@/lib/api';
import { EventsListView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export default async function EventsPage() {
  const res = await fetchPublicApi('/events', { tags: ['cms', 'event'], revalidate: 30 });
  return <EventsListView events={res?.data || []} />;
}
