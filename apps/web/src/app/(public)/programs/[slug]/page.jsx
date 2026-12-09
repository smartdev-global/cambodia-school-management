import { notFound } from 'next/navigation';
import { fetchPublicApi } from '@/lib/api';
import { CmsPageView } from '@/components/public/CmsPageView';

export const dynamic = 'force-dynamic';

export default async function ProgramDetailPage({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/pages/programs-${slug}`, { tags: ['cms', 'page'], revalidate: 30 });
  if (!res?.data) notFound();
  return <CmsPageView page={res.data} />;
}
