import { notFound } from 'next/navigation';
import { fetchPublicApi } from '@/lib/api';
import { CareerDetailView } from '@/components/public/CareerDetailView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/careers/${slug}`, { tags: ['cms', 'careers'], revalidate: 30 });
  const job = res?.data;
  if (!job) return { title: 'Position Not Found' };
  return {
    title: `${job.title?.en || 'Career'} | Careers`,
    description: job.summary?.en || 'Tech Teacher Recruitment',
  };
}

export default async function CareerDetailPage({ params }) {
  const { slug } = await params;
  const [settingsRes, res] = await Promise.all([
    fetchPublicApi('/settings', { tags: ['cms', 'settings'], revalidate: 30 }),
    fetchPublicApi(`/careers/${slug}`, { tags: ['cms', 'careers'], revalidate: 30 }),
  ]);
  if (settingsRes?.data?.careersEnabled === false || !res?.data) notFound();
  return <CareerDetailView job={res.data} />;
}
