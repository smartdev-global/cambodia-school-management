'use client';

import Link from 'next/link';
import { MapPin, Phone, Mail, Clock, Send, GraduationCap, FileSearch } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { t, resolveMediaUrl, stripDangerousHtml } from '@/lib/api';
import { InquiryForm } from './InquiryForm';
import { ContentBlocksView } from './ContentBlocksView';
import { useMenuBanner, PageBreadcrumb } from './PublicShell';

export function CmsPageView({ page, settings = null }) {
  const { lang } = useLanguage();
  const resolvedBanner = useMenuBanner(page?.bannerImage || '');
  const bannerBg = resolvedBanner ? resolveMediaUrl(resolvedBanner) : '';
  const layoutMode = page?.layoutMode || 'standard';
  const containerWidth = layoutMode === 'standard' ? 'max-w-5xl' : 'max-w-7xl';
  const contentShellClass =
    layoutMode === 'landing'
      ? 'space-y-6'
      : 'bg-white rounded-2xl border border-slate-200 p-8 lg:p-12 shadow-md';

  const hasBlocks =
    Array.isArray(page?.contentBlocks) &&
    page.contentBlocks.some(
      (b) =>
        b?.type === 'divider' ||
        Boolean(b?.textEn?.trim()) ||
        Boolean(b?.textKm?.trim()) ||
        Boolean(b?.bodyEn?.trim()) ||
        Boolean(b?.bodyKm?.trim()) ||
        Boolean(b?.url?.trim()) ||
        (Array.isArray(b?.items) && b.items.length > 0)
    );
  const rawHtml = stripDangerousHtml(t(page?.content, lang));
  const hasHtml =
    Boolean(rawHtml.replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').trim()) ||
    /<(img|iframe|video|table|hr)\b/i.test(rawHtml);
  const showContentCard = Boolean(page?.featuredImage) || hasBlocks || hasHtml;

  return (
    <div>
      <section
        style={
          bannerBg
            ? {
                backgroundImage: `linear-gradient(120deg, rgba(10, 37, 88, 0.84) 0%, rgba(21, 66, 150, 0.72) 100%), url("${bannerBg}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : {
                background: 'linear-gradient(120deg, var(--brand-primary, #0a2558) 0%, var(--brand-secondary, #1d6ef5) 100%)',
              }
        }
        className="text-white py-12 lg:py-16"
      >
        <div className={`${containerWidth} mx-auto px-4 animate-fade-up`}>
          <PageBreadcrumb currentTitle={t(page.title, lang)} />
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#facc15] text-xs font-bold uppercase tracking-wider mb-3 border border-white/20">
            {String(page.template || 'page').replace(/_/g, ' ')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{t(page.title, lang)}</h1>
          {page.excerpt && (
            <p className="text-slate-200 text-base mt-3 max-w-3xl leading-relaxed">{t(page.excerpt, lang)}</p>
          )}
        </div>
      </section>

      <div className={`${containerWidth} mx-auto px-4 ${layoutMode === 'landing' ? 'py-10' : '-mt-6 relative z-10 pb-8'} animate-fade-up`} style={{ animationDelay: '100ms' }}>
        {showContentCard && (
          <div className={contentShellClass}>
            {page.featuredImage && (
              <img
                src={resolveMediaUrl(page.featuredImage)}
                alt={t(page.title, lang)}
                className="w-full h-72 object-cover rounded-xl mb-8"
              />
            )}

            {hasBlocks ? (
              <ContentBlocksView blocks={page.contentBlocks} lang={lang} />
            ) : (
              <div
                className="prose-school text-base"
                dangerouslySetInnerHTML={{ __html: rawHtml }}
              />
            )}
          </div>
        )}

        {page.template === 'contact' && settings && (
          <div className={`${showContentCard ? 'mt-8' : ''} grid grid-cols-1 lg:grid-cols-12 gap-6`}>
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h3 className="text-lg font-extrabold text-[#0a2558]">
                {lang === 'km' ? 'ព័ត៌មានទំនាក់ទំនងសាលារៀន' : 'Campus Contact Details'}
              </h3>
              <div className="space-y-3 text-sm text-slate-600">
                {t(settings.address, lang) && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#1d6ef5] shrink-0 mt-1" />
                    <span>{t(settings.address, lang)}</span>
                  </div>
                )}
                {settings.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-[#1d6ef5] shrink-0" />
                    <a href={`tel:${settings.phone}`} className="font-semibold text-slate-800 hover:text-[#1d6ef5]">
                      {settings.phone}
                    </a>
                  </div>
                )}
                {settings.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-[#1d6ef5] shrink-0" />
                    <a href={`mailto:${settings.email}`} className="font-semibold text-slate-800 hover:text-[#1d6ef5]">
                      {settings.email}
                    </a>
                  </div>
                )}
                {t(settings.workingHours, lang) && (
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-[#1d6ef5] shrink-0" />
                    <span>{t(settings.workingHours, lang)}</span>
                  </div>
                )}
              </div>
              {settings.socialLinks?.telegram && (
                <a
                  href={settings.socialLinks.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-bold shadow-sm transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  {lang === 'km' ? 'ទាក់ទងតាម Telegram' : 'Chat with Us on Telegram'}
                </a>
              )}
            </div>

            {settings.mapEmbedUrl && (
              <div className="lg:col-span-7 relative bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm min-h-[280px]">
                <iframe
                  src={settings.mapEmbedUrl}
                  title="School Campus Map"
                  className="w-full h-full min-h-[280px] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <a
                  href={settings.mapEmbedUrl.replace('&output=embed', '').replace('output=embed&', '').replace('?output=embed', '')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-white/95 hover:bg-white text-[#0a2558] text-xs font-bold shadow-md border border-slate-200 transition"
                >
                  {lang === 'km' ? 'បើកក្នុង Google Maps →' : 'Open in Google Maps →'}
                </a>
              </div>
            )}
          </div>
        )}

        {page.template === 'admissions' && (
          <div className={`${showContentCard ? 'mt-8' : ''} rounded-2xl bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white p-6 sm:p-8 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-5`}>
            <div className="space-y-1.5">
              <span className="inline-block px-3 py-0.5 rounded-full bg-white/15 text-[#facc15] text-[11px] font-bold uppercase tracking-wider">
                {lang === 'km' ? 'ប្រព័ន្ធចុះឈ្មោះអនឡាញ' : 'Online Admissions Portal'}
              </span>
              <h3 className="text-xl sm:text-2xl font-extrabold">
                {lang === 'km' ? 'ដាក់ពាក្យចូលរៀន ឬតាមដានស្ថានភាពពាក្យសុំ' : 'Apply Online or Track Your Application'}
              </h3>
              <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
                {lang === 'km'
                  ? 'បំពេញទម្រង់ចុះឈ្មោះ ៤ ជំហាន ដើម្បីទទួលបានលេខកូដតាមដានភ្លាមៗ។'
                  : 'Complete our 4-step bilingual student enrollment wizard and get an instant reference code to track review & interview status.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/apply"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#facc15] hover:brightness-105 text-[#0a2558] text-xs font-extrabold shadow-sm transition"
              >
                <GraduationCap className="w-4 h-4" />
                {lang === 'km' ? 'ចាប់ផ្តើមចុះឈ្មោះ' : 'Start Online Enrollment'}
              </Link>
              <Link
                href="/apply"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/25 transition"
              >
                <FileSearch className="w-4 h-4" />
                {lang === 'km' ? 'តាមដានពាក្យសុំ' : 'Track Status'}
              </Link>
            </div>
          </div>
        )}

        {(page.formSlug || page.template === 'contact' || page.template === 'admissions') && (
          <div className={showContentCard || page.template === 'contact' ? 'mt-8' : ''}>
            <InquiryForm
              formSlug={page.formSlug || ''}
              type={page.template === 'admissions' ? 'admission' : 'contact'}
            />
          </div>
        )}
      </div>
    </div>
  );
}
