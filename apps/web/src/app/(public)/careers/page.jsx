import { notFound } from 'next/navigation';
import { fetchPublicApi } from '@/lib/api';
import { buildSeoMetadata, getPublicSeoRecord } from '@/lib/seo';
import { CareersView } from '@/components/public/CareersView';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildSeoMetadata(
    'careers',
    'Careers & Tech Faculty Openings',
    'Join our Robotics, Coding, AI, and STEM teaching team.'
  );
}

export default async function CareersPage() {
  const [settingsRes, res, seo] = await Promise.all([
    fetchPublicApi('/settings', { tags: ['cms', 'settings'], revalidate: 30 }),
    fetchPublicApi('/careers?limit=50', { tags: ['cms', 'careers'], revalidate: 30 }),
    getPublicSeoRecord('careers'),
  ]);
  if (settingsRes?.data?.careersEnabled === false) notFound();
  return <CareersView jobs={res?.data || []} seo={seo} />;
}
