import { fetchPublicApi } from '@/lib/api';
import { buildSeoMetadata } from '@/lib/seo';
import { HomeView } from '@/components/public/HomeView';
import { HomeCampusesStrip } from '@/components/public/BranchesClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildSeoMetadata('home', 'Home', 'Official School Website & Dynamic CMS');
}

export default async function HomePage() {
  const [homepageRes, settingsRes, branchesRes] = await Promise.all([
    fetchPublicApi('/homepage', { tags: ['cms', 'homepage'], revalidate: 30 }),
    fetchPublicApi('/settings', { tags: ['cms', 'settings'], revalidate: 30 }),
    fetchPublicApi('/branches', { tags: ['cms', 'branches'], revalidate: 60 }),
  ]);

  return (
    <>
      <HomeView homepage={homepageRes?.data || {}} settings={settingsRes?.data || {}} />
      <HomeCampusesStrip branches={Array.isArray(branchesRes?.data) ? branchesRes.data : []} />
    </>
  );
}
