'use client';

import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { resolveMediaUrl, resolveVideoEmbed } from '@/lib/api';

export function ContentBlocksView({ blocks = [], lang = 'en' }) {
  return (
    <div className="space-y-4">
      {blocks.map((block, idx) => {
        const text = (lang === 'km' && block.textKm ? block.textKm : block.textEn) || '';
        const body = (lang === 'km' && block.bodyKm ? block.bodyKm : block.bodyEn) || '';
        const subtitle = (lang === 'km' && block.subtitleKm ? block.subtitleKm : block.subtitleEn) || '';

        const alignClass =
          block.align === 'center'
            ? 'text-center'
            : block.align === 'right'
              ? 'text-right'
              : block.align === 'justify'
                ? 'text-justify'
                : 'text-left';

        const presetClasses = {
          none: '',
          info: 'bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-xl text-blue-950',
          quote: 'bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r-xl italic text-rose-950',
          tip: 'bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl text-emerald-950',
          warning: 'bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl text-amber-950',
          dark: 'bg-[#0a2558] text-white p-4 rounded-xl',
        }[block.preset || 'none'];

        const containerPad =
          block.containerMode === 'compact'
            ? 'p-2'
            : block.containerMode === 'boxed'
              ? 'p-4 border border-slate-200 rounded-2xl shadow-xs'
              : '';

        const decorations = [
          block.underline ? 'underline' : '',
          block.strikethrough ? 'line-through' : '',
        ]
          .filter(Boolean)
          .join(' ');

        const wrapperStyle = {
          marginTop: block.marginTop ? `${block.marginTop}px` : undefined,
          marginBottom: block.marginBottom ? `${block.marginBottom}px` : undefined,
          marginLeft: block.marginLeft ? `${block.marginLeft}px` : undefined,
          marginRight: block.marginRight ? `${block.marginRight}px` : undefined,
          width: block.width ? `${block.width}px` : undefined,
          height: block.height ? `${block.height}px` : undefined,
          backgroundColor: block.bgColor || undefined,
          borderLeft: block.accentBarColor ? `4px solid ${block.accentBarColor}` : undefined,
          paddingLeft: block.accentBarColor ? '14px' : undefined,
        };

        const textStyle = {
          color: block.color || undefined,
          fontSize: block.fontSize || undefined,
          lineHeight: block.lineHeight || undefined,
          letterSpacing: block.letterSpacing || undefined,
          fontWeight: block.bold ? '700' : undefined,
          fontStyle: block.italic ? 'italic' : undefined,
          textDecoration: decorations || undefined,
        };

        if (block.type === 'button') {
          return (
            <div key={block.id || idx} className={alignClass} style={wrapperStyle}>
              <Link
                href={block.url || '/'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1d6ef5] hover:opacity-90 text-white text-sm font-bold shadow-sm transition"
                style={block.color ? { backgroundColor: block.color } : undefined}
              >
                {text} →
              </Link>
            </div>
          );
        }

        if (block.type === 'link') {
          return (
            <div key={block.id || idx} className={alignClass} style={wrapperStyle}>
              <Link
                href={block.url || '/'}
                className="text-sm font-bold text-[#1d6ef5] hover:underline"
                style={textStyle}
              >
                {text}
              </Link>
            </div>
          );
        }

        if (block.type === 'image' && block.url) {
          return (
            <figure key={block.id || idx} className="my-4" style={wrapperStyle}>
              <img
                src={resolveMediaUrl(block.url)}
                alt={text}
                className="w-full max-h-96 object-cover rounded-2xl"
              />
              {text && <figcaption className="text-xs text-slate-500 mt-2 text-center">{text}</figcaption>}
            </figure>
          );
        }

        if (block.type === 'video' && block.url) {
          const embed = resolveVideoEmbed(block.url);
          return (
            <div key={block.id || idx} className="my-4 rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-black" style={wrapperStyle}>
              {embed.kind === 'video' ? (
                <video src={embed.src} controls className="w-full max-h-96 bg-black" />
              ) : (
                <iframe
                  src={embed.src}
                  title={text || 'Video'}
                  className="w-full aspect-video"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )}
              {text && <div className="px-4 py-2 bg-white text-xs text-slate-600 border-t border-slate-100">{text}</div>}
            </div>
          );
        }

        if (block.type === 'accordion') {
          return (
            <details key={block.id || idx} className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-4" style={wrapperStyle}>
              <summary className="flex items-center justify-between cursor-pointer font-bold text-sm text-[#0a2558] list-none">
                <span>{text}</span>
                <ChevronDown className="w-4 h-4 text-slate-500 group-open:rotate-180 transition-transform" />
              </summary>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">{body}</p>
            </details>
          );
        }

        if (block.type === 'advertising') {
          return (
            <div
              key={block.id || idx}
              style={wrapperStyle}
              className="rounded-2xl bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md"
            >
              <div>
                <h3 className="text-lg font-extrabold">{text}</h3>
                {subtitle && <p className="text-xs text-blue-100 mt-1">{subtitle}</p>}
              </div>
              <Link
                href={block.url || '/admissions'}
                className="shrink-0 px-5 py-2.5 rounded-full bg-[#facc15] hover:bg-yellow-300 text-[#0a2558] text-xs font-extrabold transition"
              >
                {lang === 'km' ? 'ស្វែងយល់បន្ថែម →' : 'Learn More →'}
              </Link>
            </div>
          );
        }

        if (block.type === 'bullet') {
          const lines = text.split('\n').filter(Boolean);
          return (
            <ul key={block.id || idx} className={`list-disc pl-6 space-y-1.5 text-slate-700 ${alignClass} ${containerPad}`} style={{ ...wrapperStyle, ...textStyle }}>
              {lines.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          );
        }

        if (['h1', 'h2', 'h3', 'h4', 'h5'].includes(block.type)) {
          const sizeMap = {
            h1: 'text-2xl font-extrabold',
            h2: 'text-xl font-bold',
            h3: 'text-lg font-bold',
            h4: 'text-base font-bold',
            h5: 'text-sm font-bold uppercase tracking-wide',
          };
          return (
            <h2 key={block.id || idx} className={`${sizeMap[block.type]} text-[#0a2558] ${alignClass} ${presetClasses} ${containerPad}`} style={{ ...wrapperStyle, ...textStyle }}>
              {text}
            </h2>
          );
        }

        return (
          <p key={block.id || idx} className={`text-base text-slate-700 leading-relaxed whitespace-pre-line ${alignClass} ${presetClasses} ${containerPad}`} style={{ ...wrapperStyle, ...textStyle }}>
            {text}
          </p>
        );
      })}
    </div>
  );
}
