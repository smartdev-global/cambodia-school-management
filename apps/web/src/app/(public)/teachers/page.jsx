import { fetchPublicApi } from '@/lib/api';
import { buildSeoMetadata, getPublicSeoRecord } from '@/lib/seo';
import { TeachersView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildSeoMetadata('teachers', 'Teachers & Academic Staff', 'Meet our educators and leadership team.');
}

export default async function TeachersPage() {
  const [res, seo] = await Promise.all([
    fetchPublicApi('/teachers', { tags: ['cms', 'teachers'], revalidate: 30 }),
    getPublicSeoRecord('teachers'),
  ]);
  return <TeachersView teachers={res?.data || []} seo={seo} />;
}
