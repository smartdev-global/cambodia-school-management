'use client';

import { useLanguage } from '@/context/LanguageContext';
import { t, resolveMediaUrl } from '@/lib/api';
import { useMenuBanner, PageBreadcrumb } from './PublicShell';

export function PublicPageHero({
  badge,
  title,
  subtitle,
  maxWidth = 'max-w-5xl',
  align = 'left',
  backgroundImage = '',
  compact = false,
}) {
  const { lang } = useLanguage();
  const resolvedBanner = useMenuBanner(backgroundImage);
  const bgUrl = resolvedBanner ? resolveMediaUrl(resolvedBanner) : '';
  const resolvedTitle = typeof title === 'string' ? title : t(title, lang);
  const resolvedBadge = typeof badge === 'string' ? badge : t(badge, lang);
  const resolvedSubtitle = typeof subtitle === 'string' ? subtitle : t(subtitle, lang);
  const isCenter = align === 'center';

  return (
    <section
      style={
        bgUrl
          ? {
              backgroundImage: `linear-gradient(120deg, rgba(10, 37, 88, 0.84) 0%, rgba(21, 66, 150, 0.72) 100%), url("${bgUrl}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : {
              background: 'linear-gradient(120deg, var(--brand-primary, #0a2558) 0%, var(--brand-secondary, #1d6ef5) 100%)',
            }
      }
      className={`text-white ${compact ? 'py-12' : 'py-12 lg:py-16'}`}
    >
      <div className={`${maxWidth} mx-auto px-4 animate-fade-up ${isCenter ? 'text-center' : ''}`}>
        <PageBreadcrumb currentTitle={resolvedTitle} className={isCenter ? 'justify-center' : ''} />
        {resolvedBadge && (
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#facc15] text-xs font-bold uppercase tracking-wider mb-3 border border-white/20">
            {resolvedBadge}
          </span>
        )}
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{resolvedTitle}</h1>
        {resolvedSubtitle && (
          <p className={`text-slate-200 text-sm sm:text-base mt-3 max-w-2xl leading-relaxed ${isCenter ? 'mx-auto' : ''}`}>
            {resolvedSubtitle}
          </p>
        )}
      </div>
    </section>
  );
}
