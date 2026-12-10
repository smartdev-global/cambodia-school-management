import { fetchPublicApi } from '@/lib/api';
import { buildSeoMetadata, getPublicSeoRecord } from '@/lib/seo';
import { DocumentsView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildSeoMetadata('documents', 'School Documents & Forms', 'Download handbooks, calendars, and admission forms.');
}

export default async function DocumentsPage() {
  const [res, seo] = await Promise.all([
    fetchPublicApi('/documents', { tags: ['cms', 'document'], revalidate: 30 }),
    getPublicSeoRecord('documents'),
  ]);
  return <DocumentsView docs={res?.data || []} seo={seo} />;
}
