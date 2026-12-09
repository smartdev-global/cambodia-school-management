import { notFound } from 'next/navigation';
import { fetchPublicApi, resolveMediaUrl } from '@/lib/api';
import { CmsPageView } from '@/components/public/CmsPageView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/pages/programs-${slug}`, { tags: ['cms', 'page'], revalidate: 30 });
  const page = res?.data;
  if (!page) return { title: 'Program Not Found' };
  const title = page.seo?.metaTitle?.en || page.title?.en || page.title?.km;
  const description = page.seo?.metaDescription?.en || page.excerpt?.en || page.excerpt?.km || '';
  const image = page.featuredImage ? resolveMediaUrl(page.featuredImage) : null;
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
  const res = await fetchPublicApi(`/pages/programs-${slug}`, { tags: ['cms', 'page'], revalidate: 30 });
  if (!res?.data) notFound();
  return <CmsPageView page={res.data} />;
}
