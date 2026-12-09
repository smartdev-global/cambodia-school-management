import { notFound } from 'next/navigation';
import { fetchPublicApi, resolveMediaUrl } from '@/lib/api';
import { EventDetailView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/events/${slug}`, { tags: ['cms', 'event'], revalidate: 30 });
  const event = res?.data;
  if (!event) return { title: 'Event Not Found' };
  const title = event.title?.en || event.title?.km;
  const description = event.description?.en || event.description?.km || '';
  const image = event.coverImage ? resolveMediaUrl(event.coverImage) : null;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      ...(image ? { images: [{ url: image }] } : {}),
    },
  };
}

export default async function EventDetailPage({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/events/${slug}`, { tags: ['cms', 'event'], revalidate: 30 });
  if (!res?.data) notFound();
  return <EventDetailView event={res.data} />;
}
