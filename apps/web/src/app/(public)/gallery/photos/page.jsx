import { fetchPublicApi } from '@/lib/api';
import { buildSeoMetadata, getPublicSeoRecord } from '@/lib/seo';
import { GalleryView } from '@/components/public/PublicViews';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildSeoMetadata('gallery-photos', 'Photo Gallery', 'Moments from campus life and student activities.');
}

export default async function PhotoGalleryPage() {
  const [res, seo] = await Promise.all([
    fetchPublicApi('/galleries?type=photo', { tags: ['cms', 'gallery'], revalidate: 30 }),
    getPublicSeoRecord('gallery-photos'),
  ]);
  return <GalleryView galleries={res?.data || []} mode="photo" seo={seo} />;
}
