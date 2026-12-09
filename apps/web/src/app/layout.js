import { cookies } from 'next/headers';
import './globals.css';
import { Providers } from '@/components/Providers';
import { fetchPublicApi } from '@/lib/api';

export const metadata = {
  title: 'RoboTech Academy Siem Reap | សាលារៀន រ៉ូបូតិច អាខាដេមី សៀមរាប',
  description: 'Dynamic Cambodian Private School Management System, Public Website & Admin CMS.',
};

export default async function RootLayout({ children }) {
  const cookieStore = await cookies();
  const savedLang = cookieStore.get('school_lang')?.value;
  let initialLang = savedLang === 'km' || savedLang === 'en' ? savedLang : null;
  if (!initialLang) {
    const settingsRes = await fetchPublicApi('/settings', { revalidate: 60 });
    const defLang = settingsRes?.data?.defaultLanguage;
    initialLang = defLang === 'km' ? 'km' : 'en';
  }

  return (
    <html lang={initialLang} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Khmer:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <Providers initialLang={initialLang}>{children}</Providers>
      </body>
    </html>
  );
}
