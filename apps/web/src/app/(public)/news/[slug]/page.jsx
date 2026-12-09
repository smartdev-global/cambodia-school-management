import { notFound } from 'next/navigation';
import { fetchPublicApi, resolveMediaUrl } from '@/lib/api';
import { NewsDetailView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/contents/${slug}`, { tags: ['cms', 'content'], revalidate: 30 });
  const item = res?.data;
  if (!item) return { title: 'Article Not Found' };
  const title = item.seo?.metaTitle?.en || item.title?.en || item.title?.km;
  const description = item.seo?.metaDescription?.en || item.excerpt?.en || item.excerpt?.km || '';
  const image = item.featuredImage ? resolveMediaUrl(item.featuredImage) : null;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      ...(image ? { images: [{ url: image }] } : {}),
    },
  };
}

export default async function NewsDetailPage({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/contents/${slug}`, { tags: ['cms', 'content'], revalidate: 30 });
  if (!res?.data) notFound();
  return <NewsDetailView item={res.data} />;
}
