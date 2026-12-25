import { notFound } from 'next/navigation';
import { fetchPublicApi } from '@/lib/api';
import { CmsPageView } from '@/components/public/CmsPageView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/pages/${encodeURIComponent(slug)}`, { tags: ['cms', 'page'], revalidate: 0 });
  const page = res?.data;
  if (!page) return { title: 'Page Not Found' };
  return {
    title: page.seo?.metaTitle?.en || page.title?.en,
    description: page.seo?.metaDescription?.en || page.excerpt?.en,
  };
}

export default async function DynamicCmsPage({ params }) {
  const { slug } = await params;
  const [res, settingsRes] = await Promise.all([
    fetchPublicApi(`/pages/${encodeURIComponent(slug)}`, { tags: ['cms', 'page'], revalidate: 0 }),
    fetchPublicApi('/settings', { tags: ['cms', 'settings'], revalidate: 0 }),
  ]);
  if (!res?.data) notFound();
  return <CmsPageView page={res.data} settings={settingsRes?.data || null} />;
}
