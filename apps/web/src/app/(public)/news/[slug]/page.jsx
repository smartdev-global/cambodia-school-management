import { notFound } from 'next/navigation';
import { fetchPublicApi } from '@/lib/api';
import { NewsDetailView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export default async function NewsDetailPage({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/contents/${slug}`, { tags: ['cms', 'content'], revalidate: 30 });
  if (!res?.data) notFound();
  return <NewsDetailView item={res.data} />;
}
