import { fetchPublicApi } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const now = new Date();

  const staticRoutes = [
    '',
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
    priority: path === '' ? 1.0 : 0.8,
  }));

  const [contentsRes, eventsRes, formsRes] = await Promise.all([
    fetchPublicApi('/contents?limit=100', { revalidate: 300 }),
    fetchPublicApi('/events?limit=100', { revalidate: 300 }),
    fetchPublicApi('/forms', { revalidate: 300 }),
  ]);

  const contentEntries = (contentsRes?.data || []).map((item) => ({
    url: `${siteUrl}/news/${item.slug}`,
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

  return [...staticRoutes, ...contentEntries, ...eventEntries, ...formEntries];
}
