import { fetchPublicApi } from '@/lib/api';
import { HomeView } from '@/components/public/HomeView';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [homepageRes, settingsRes] = await Promise.all([
    fetchPublicApi('/homepage', { tags: ['cms', 'homepage'], revalidate: 30 }),
    fetchPublicApi('/settings', { tags: ['cms', 'settings'], revalidate: 30 }),
  ]);

  return <HomeView homepage={homepageRes?.data || {}} settings={settingsRes?.data || {}} />;
}
