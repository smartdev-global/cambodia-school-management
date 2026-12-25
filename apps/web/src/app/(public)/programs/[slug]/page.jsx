import { notFound } from 'next/navigation';
import { fetchPublicApi, resolveMediaUrl } from '@/lib/api';
import { CmsPageView } from '@/components/public/CmsPageView';
import { NewsDetailView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

async function resolveProgramData(slug) {
  const cleanSlug = decodeURIComponent(String(slug || '')).toLowerCase().replace(/^\/+|\/+$/g, '');
  const [pageRes, barePageRes, contentRes, prefixedContentRes, settingsRes] = await Promise.all([
    fetchPublicApi(`/pages/programs-${encodeURIComponent(cleanSlug)}`, { tags: ['cms', 'page'], revalidate: 0 }),
    fetchPublicApi(`/pages/${encodeURIComponent(cleanSlug)}`, { tags: ['cms', 'page'], revalidate: 0 }),
    fetchPublicApi(`/contents/${encodeURIComponent(cleanSlug)}`, { tags: ['cms', 'content'], revalidate: 0 }),
    fetchPublicApi(`/contents/programs-${encodeURIComponent(cleanSlug)}`, { tags: ['cms', 'content'], revalidate: 0 }),
    fetchPublicApi('/settings', { tags: ['cms', 'settings'], revalidate: 0 }),
  ]);

  const page = pageRes?.data || barePageRes?.data || null;
  const content = contentRes?.data || prefixedContentRes?.data || null;

  if (!page && !content) return { mode: null, data: null, settings: null };
  if (content && (!page || new Date(content.updatedAt || 0) >= new Date(page.updatedAt || 0))) {
    return { mode: 'content', data: content, settings: settingsRes?.data || null };
  }
  return { mode: 'page', data: page, settings: settingsRes?.data || null };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { data } = await resolveProgramData(slug);
  if (!data) return { title: 'Program Not Found' };
  const title = data.seo?.metaTitle?.en || data.title?.en || data.title?.km;
  const description = data.seo?.metaDescription?.en || data.excerpt?.en || data.excerpt?.km || '';
  const image = data.featuredImage ? resolveMediaUrl(data.featuredImage) : null;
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

export default async function ProgramDetailPage({ params }) {
  const { slug } = await params;
  const { mode, data, settings } = await resolveProgramData(slug);
  if (!data) notFound();
  if (mode === 'content') {
    return <NewsDetailView item={data} />;
  }
  return <CmsPageView page={data} settings={settings} />;
}
