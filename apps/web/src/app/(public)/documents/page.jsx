import { fetchPublicApi } from '@/lib/api';
import { DocumentsView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export default async function DocumentsPage() {
  const res = await fetchPublicApi('/documents', { tags: ['cms', 'document'], revalidate: 30 });
  return <DocumentsView docs={res?.data || []} />;
}
