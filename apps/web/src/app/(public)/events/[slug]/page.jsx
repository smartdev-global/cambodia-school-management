import { notFound } from 'next/navigation';
import { fetchPublicApi } from '@/lib/api';
import { EventDetailView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export default async function EventDetailPage({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/events/${slug}`, { tags: ['cms', 'event'], revalidate: 30 });
  if (!res?.data) notFound();
  return <EventDetailView event={res.data} />;
}
