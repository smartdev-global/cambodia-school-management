'use client';

import { useLanguage } from '@/context/LanguageContext';
import { t, resolveMediaUrl } from '@/lib/api';
import { InquiryForm } from './InquiryForm';
import { ContentBlocksView } from './ContentBlocksView';

export function CmsPageView({ page }) {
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
