import { fetchPublicApi } from '@/lib/api';
import { GalleryView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export default async function PhotoGalleryPage() {
  const res = await fetchPublicApi('/galleries?type=photo', { tags: ['cms', 'gallery'], revalidate: 30 });
  return <GalleryView galleries={res?.data || []} mode="photo" />;
}
