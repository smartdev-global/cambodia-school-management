import { fetchPublicApi } from '@/lib/api';
import { NewsListView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export default async function NewsPage({ searchParams }) {
  const sp = await searchParams;
  const category = sp?.category || '';
  const search = sp?.search || '';
  const qs = new URLSearchParams();
  if (category) qs.set('category', category);
  if (search) qs.set('search', search);

  const [newsRes, catRes] = await Promise.all([
    fetchPublicApi(`/contents?${qs.toString()}`, { tags: ['cms', 'content'], revalidate: 30 }),
    fetchPublicApi('/categories', { tags: ['cms', 'category'], revalidate: 30 }),
  ]);

  return (
    <NewsListView
      items={newsRes?.data || []}
      categories={catRes?.data || []}
      activeCategory={category}
      initialSearch={search}
    />
  );
}
