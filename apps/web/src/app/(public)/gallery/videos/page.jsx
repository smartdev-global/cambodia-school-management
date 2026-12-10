import { fetchPublicApi } from '@/lib/api';
import { buildSeoMetadata, getPublicSeoRecord } from '@/lib/seo';
import { GalleryView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildSeoMetadata('gallery-videos', 'Video Gallery', 'Campus highlights and student project showcases.');
}

export default async function VideoGalleryPage() {
  const [res, seo] = await Promise.all([
    fetchPublicApi('/galleries?type=video', { tags: ['cms', 'gallery'], revalidate: 30 }),
    getPublicSeoRecord('gallery-videos'),
  ]);
  return <GalleryView galleries={res?.data || []} mode="video" seo={seo} />;
}
