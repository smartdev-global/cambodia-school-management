import { fetchPublicApi } from '@/lib/api';
import { GalleryView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export default async function VideoGalleryPage() {
  const res = await fetchPublicApi('/galleries?type=video', { tags: ['cms', 'gallery'], revalidate: 30 });
  return <GalleryView galleries={res?.data || []} mode="video" />;
}
