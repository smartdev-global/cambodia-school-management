import { fetchPublicApi, resolveMediaUrl } from './api';

export async function getPublicSeoRecord(routeKey) {
  const res = await fetchPublicApi(`/seo?routeKey=${encodeURIComponent(routeKey)}`, {
    tags: ['cms', 'seo'],
    revalidate: 30,
  });
  return res?.data || null;
}

export async function buildSeoMetadata(routeKey, fallbackTitle, fallbackDescription = '') {
  const seo = await getPublicSeoRecord(routeKey);
  const title = seo?.metaTitle?.en || seo?.metaTitle?.km || fallbackTitle;
  const description = seo?.metaDescription?.en || seo?.metaDescription?.km || fallbackDescription;
  const ogImage = seo?.ogImage ? resolveMediaUrl(seo.ogImage) : null;

  return {
    title,
    description,
    ...(Array.isArray(seo?.keywords) && seo.keywords.length > 0 ? { keywords: seo.keywords } : {}),
    ...(seo?.noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title,
      description,
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
  };
}
