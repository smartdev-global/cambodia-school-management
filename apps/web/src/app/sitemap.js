import { fetchPublicApi } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const now = new Date();

  const staticRoutes = [
    '',
    '/apply',
    '/branches',
    '/verify',
    '/careers',
    '/tuition-calculator',
    '/search',
    '/teachers',
    '/news',
    '/events',
    '/documents',
    '/gallery/photos',
    '/gallery/videos',
    '/about',
    '/admissions',
    '/contact',
  ].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: path === '' ? 1.0 : path === '/apply' ? 0.9 : 0.8,
  }));

  const [pagesRes, contentsRes, eventsRes, formsRes, careersRes] = await Promise.all([
    fetchPublicApi('/pages?limit=100', { revalidate: 300 }),
    fetchPublicApi('/contents?limit=100', { revalidate: 300 }),
    fetchPublicApi('/events?limit=100', { revalidate: 300 }),
    fetchPublicApi('/forms', { revalidate: 300 }),
    fetchPublicApi('/careers?limit=100', { revalidate: 300 }),
  ]);

  const pageEntries = (pagesRes?.data || []).map((p) => {
    const path = p.slug?.startsWith('programs-')
      ? `/programs/${p.slug.replace(/^programs-/, '')}`
      : `/${p.slug}`;
    return {
      url: `${siteUrl}${path}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : now,
      changeFrequency: 'weekly',
      priority: 0.75,
    };
  });

  const contentEntries = (contentsRes?.data || []).map((item) => ({
    url: `${siteUrl}${item.type === 'program' ? '/programs/' : '/news/'}${item.slug}`,
    lastModified: item.updatedAt ? new Date(item.updatedAt) : now,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const eventEntries = (eventsRes?.data || []).map((ev) => ({
    url: `${siteUrl}/events/${ev.slug}`,
    lastModified: ev.updatedAt ? new Date(ev.updatedAt) : now,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const formEntries = (formsRes?.data || []).map((fm) => ({
    url: `${siteUrl}/forms/${fm.slug}`,
    lastModified: fm.updatedAt ? new Date(fm.updatedAt) : now,
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  const careerEntries = (careersRes?.data || []).map((job) => ({
    url: `${siteUrl}/careers/${job.slug}`,
    lastModified: job.updatedAt ? new Date(job.updatedAt) : now,
    changeFrequency: 'weekly',
    priority: 0.75,
  }));

  const allEntries = [...staticRoutes, ...pageEntries, ...contentEntries, ...eventEntries, ...formEntries, ...careerEntries];
  const deduped = new Map();
  for (const entry of allEntries) {
    if (!deduped.has(entry.url)) {
      deduped.set(entry.url, entry);
    }
  }
  return Array.from(deduped.values());
}
