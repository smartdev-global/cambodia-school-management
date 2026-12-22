import { cookies } from 'next/headers';
import './globals.css';
import { Providers } from '@/components/Providers';
import { fetchPublicApi, resolveMediaUrl } from '@/lib/api';

export async function generateMetadata() {
  const settingsRes = await fetchPublicApi('/settings', { tags: ['cms', 'settings'], revalidate: 0 });
  const settings = settingsRes?.data;
  const nameEn = settings?.schoolName?.en || 'RoboTech Academy Siem Reap';
  const nameKm = settings?.schoolName?.km || 'សាលារៀន រ៉ូបូតិច អាខាដេមី សៀមរាប';
  const description =
    settings?.footerDescription?.en ||
    settings?.tagline?.en ||
    'Dynamic Cambodian Private School Management System, Public Website & Admin CMS.';
  const favicon = settings?.faviconUrl ? resolveMediaUrl(settings.faviconUrl) : '/images/school-logo.jpg';
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://robotechacademysiemreap.com').replace(/\/+$/, '');

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${nameEn} | ${nameKm}`,
      template: `%s | ${nameEn}`,
    },
    description,
    icons: {
      icon: favicon,
    },
    openGraph: {
      type: 'website',
      siteName: nameEn,
      title: `${nameEn} | ${nameKm}`,
      description,
      images: [{ url: favicon }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${nameEn} | ${nameKm}`,
      description,
    },
  };
}

export default async function RootLayout({ children }) {
  const cookieStore = await cookies();
  const savedLang = cookieStore.get('school_lang')?.value;
  let initialLang = savedLang === 'km' || savedLang === 'en' ? savedLang : null;
  if (!initialLang) {
    const settingsRes = await fetchPublicApi('/settings', { tags: ['cms', 'settings'], revalidate: 0 });
    const defLang = settingsRes?.data?.defaultLanguage;
    initialLang = defLang === 'km' ? 'km' : 'en';
  }

  return (
    <html lang={initialLang} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Khmer:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <Providers initialLang={initialLang}>{children}</Providers>
      </body>
    </html>
  );
}
