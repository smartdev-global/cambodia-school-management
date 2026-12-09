'use client';

import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { t, resolveMediaUrl } from '@/lib/api';
import { InquiryForm } from './InquiryForm';
import { ContentBlocksView } from './ContentBlocksView';

export function CmsPageView({ page, settings = null }) {
  const { lang } = useLanguage();

  return (
    <div>
      <section className="bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white py-12 lg:py-16">
        <div className="max-w-5xl mx-auto px-4 animate-fade-up">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#facc15] text-xs font-bold uppercase tracking-wider mb-3 border border-white/20">
            {String(page.template || 'page').replace(/_/g, ' ')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{t(page.title, lang)}</h1>
          {page.excerpt && (
            <p className="text-slate-200 text-base mt-3 max-w-3xl leading-relaxed">{t(page.excerpt, lang)}</p>
          )}
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 -mt-6 relative z-10 pb-8 animate-fade-up" style={{ animationDelay: '100ms' }}>
        <div className="bg-white rounded-2xl border border-slate-200 p-8 lg:p-12 shadow-md">
          {page.featuredImage && (
            <img
              src={resolveMediaUrl(page.featuredImage)}
              alt={t(page.title, lang)}
              className="w-full h-72 object-cover rounded-xl mb-8"
            />
          )}

          {Array.isArray(page.contentBlocks) && page.contentBlocks.length > 0 ? (
            <ContentBlocksView blocks={page.contentBlocks} lang={lang} />
          ) : (
            <div
              className="prose-school text-base"
              dangerouslySetInnerHTML={{ __html: t(page.content, lang) }}
            />
          )}
        </div>

        {page.template === 'contact' && settings && (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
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

        {(page.formSlug || page.template === 'contact' || page.template === 'admissions') && (
          <div className="mt-8">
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
