import Link from 'next/link';
import { fetchPublicApi, resolveMediaUrl } from '@/lib/api';
import { PublicHeader, PublicFooter, FloatingContactBar, MenuBannerProvider } from '@/components/public/PublicShell';
import { AdPopupOverlay } from '@/components/public/AdPopupOverlay';
import { SmoothScrollProvider, PageLoader } from '@/components/public/Motion';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function PublicLayout({ children }) {
  const [settingsRes, headerRes, footerRes, exploreRes, popupsRes] = await Promise.all([
    fetchPublicApi('/settings', { tags: ['cms', 'settings'], revalidate: 0 }),
    fetchPublicApi('/menus?location=header', { tags: ['cms', 'menu'], revalidate: 0 }),
    fetchPublicApi('/menus?location=footer', { tags: ['cms', 'menu'], revalidate: 0 }),
    fetchPublicApi('/menus?location=footer_explore', { tags: ['cms', 'menu'], revalidate: 0 }),
    fetchPublicApi('/popups', { tags: ['cms', 'popup'], revalidate: 0 }),
  ]);

  const settings = settingsRes?.data || {};
  const headerMenus = headerRes?.data || [];
  const footerMenus = footerRes?.data || [];
  const exploreMenus = exploreRes?.data || [];
  const popups = popupsRes?.data || [];

  if (settings.maintenanceMode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white flex items-center justify-center p-6">
        <div className="max-w-lg text-center space-y-4 bg-white/10 backdrop-blur border border-white/20 rounded-3xl p-10 shadow-2xl">
          <div className="text-xs font-bold uppercase tracking-widest text-[#facc15]">Scheduled Maintenance</div>
          <h1 className="text-2xl font-extrabold">{settings.schoolName?.en || 'School Website'}</h1>
          <p className="text-sm text-blue-100">
            {settings.maintenanceMessage?.en || 'Our website is currently undergoing scheduled maintenance. Please check back shortly.'}
          </p>
          <p className="text-sm text-blue-100 font-khmer">
            {settings.maintenanceMessage?.km || 'គេហទំព័រកំពុងធ្វើការថែទាំប្រព័ន្ធបណ្តោះអាសន្ន។ សូមអភ័យទោសចំពោះការរអាក់រអួល។'}
          </p>
          <Link href="/admin/login" className="inline-block mt-4 text-xs font-semibold text-[#facc15] hover:underline">
            Admin Login →
          </Link>
        </div>
      </div>
    );
  }

  const theme = settings?.theme || {};
  const themeVars = {
    '--brand-primary': theme.primaryColor || '#0a2558',
    '--brand-secondary': theme.secondaryColor || '#1d6ef5',
    '--brand-accent': theme.accentColor || '#facc15',
    '--brand-bg': theme.pageBgColor || '#f8fafc',
    backgroundColor: theme.pageBgColor || '#f8fafc',
    ...(theme.pageBgImage
      ? {
          backgroundImage: `linear-gradient(rgba(248, 250, 252, 0.88), rgba(248, 250, 252, 0.92)), url("${resolveMediaUrl(theme.pageBgImage)}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
        }
      : {}),
  };

  return (
    <SmoothScrollProvider>
      <PageLoader
        logoUrl={resolveMediaUrl(settings?.logoUrl || '/images/school-logo.jpg')}
        schoolName={settings?.schoolName?.en || 'School Portal'}
      />
      <MenuBannerProvider menus={headerMenus}>
        <div
          style={themeVars}
          data-template={theme.template || 'modern'}
          data-header-style={theme.headerStyle || 'light'}
          className="min-h-screen flex flex-col"
        >
          <PublicHeader settings={settings} menus={headerMenus} />
          <main className="flex-1">{children}</main>
          <PublicFooter settings={settings} footerMenus={footerMenus} exploreMenus={exploreMenus} />
        <FloatingContactBar settings={settings} />
        <AdPopupOverlay popups={popups} />
        </div>
      </MenuBannerProvider>
    </SmoothScrollProvider>
  );
}
