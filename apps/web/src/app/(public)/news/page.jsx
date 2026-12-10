import { fetchPublicApi } from '@/lib/api';
import { buildSeoMetadata, getPublicSeoRecord } from '@/lib/seo';
import { NewsListView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildSeoMetadata('news', 'News & Announcements', 'Latest campus updates and announcements.');
}

export default async function NewsPage({ searchParams }) {
  const sp = await searchParams;
  const category = sp?.category || '';
  const search = sp?.search || '';
  const qs = new URLSearchParams();
  if (category) qs.set('category', category);
  if (search) qs.set('search', search);

  const [newsRes, catRes, seo] = await Promise.all([
    fetchPublicApi(`/contents?${qs.toString()}`, { tags: ['cms', 'content'], revalidate: 30 }),
    fetchPublicApi('/categories', { tags: ['cms', 'category'], revalidate: 30 }),
    getPublicSeoRecord('news'),
  ]);

  return (
    <NewsListView
      items={newsRes?.data || []}
      categories={catRes?.data || []}
      activeCategory={category}
      initialSearch={search}
      seo={seo}
    />
  );
}
