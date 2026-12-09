import { fetchPublicApi } from '@/lib/api';
import { TeachersView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export default async function TeachersPage() {
  const res = await fetchPublicApi('/teachers', { tags: ['cms', 'teachers'], revalidate: 30 });
  return <TeachersView teachers={res?.data || []} />;
}
