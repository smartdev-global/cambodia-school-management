'use client';

import Link from 'next/link';
import { ChevronDown, FileDown, MapPin, Quote } from 'lucide-react';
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

        if (block.type === 'cards') {
          const cols = Number(block.columns || 3);
          const gridClass =
            cols === 1
              ? 'grid-cols-1'
              : cols === 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : cols === 4
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
          const cardAlign =
            block.cardAlign === 'center'
              ? 'text-center items-center'
              : block.cardAlign === 'right'
                ? 'text-right items-end'
                : 'text-left items-start';
          return (
            <div key={block.id || idx} style={wrapperStyle} className="py-2 space-y-4">
              {text && (
                <h3 className={`text-xl sm:text-2xl font-extrabold text-[#0a2558] ${alignClass}`}>
                  {text}
                </h3>
              )}
              <div className={`grid ${gridClass} gap-5`}>
                {(block.items || []).map((card, cIdx) => {
                  const badge = lang === 'km' ? card.badgeKm || card.badgeEn : card.badgeEn || card.badgeKm;
                  const title = lang === 'km' ? card.titleKm || card.titleEn : card.titleEn || card.titleKm;
                  const desc = lang === 'km' ? card.descKm || card.descEn : card.descEn || card.descKm;
                  const cta = lang === 'km' ? card.ctaLabelKm || card.ctaLabelEn : card.ctaLabelEn || card.ctaLabelKm;
                  return (
                    <div
                      key={cIdx}
                      className={`bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col`}
                    >
                      {card.imageUrl && (
                        <div className="h-44 bg-slate-100 overflow-hidden">
                          <img
                            src={resolveMediaUrl(card.imageUrl)}
                            alt={title || ''}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className={`p-5 flex-1 flex flex-col ${cardAlign}`}>
                        {badge && (
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold mb-2">
                            {badge}
                          </span>
                        )}
                        <h4 className="font-bold text-base text-[#0a2558]">{title}</h4>
                        {desc && <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed flex-1">{desc}</p>}
                        {card.url && (
                          <Link
                            href={card.url}
                            className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#1d6ef5] hover:underline"
                          >
                            {cta || (lang === 'km' ? 'មើលលម្អិត' : 'Learn More')} →
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }

        if (block.type === 'split') {
          const isRight = block.mediaPosition === 'right';
          const ctaUrl = block.items?.[0]?.ctaUrl || '';
          return (
            <div
              key={block.id || idx}
              style={wrapperStyle}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-slate-50/70 rounded-2xl border border-slate-200 p-5 sm:p-7"
            >
              <div className={`lg:col-span-5 ${isRight ? 'lg:order-2' : ''}`}>
                {block.url ? (
                  <img
                    src={resolveMediaUrl(block.url)}
                    alt={text || ''}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-64 object-cover rounded-2xl shadow-sm"
                  />
                ) : (
                  <div className="w-full h-56 rounded-2xl bg-gradient-to-br from-[#0a2558] to-[#1d6ef5] flex items-center justify-center text-white/80 text-xs font-semibold">
                    Split Section Image
                  </div>
                )}
              </div>
              <div className={`lg:col-span-7 space-y-3 ${isRight ? 'lg:order-1' : ''}`}>
                {text && <h3 className="text-xl sm:text-2xl font-extrabold text-[#0a2558]">{text}</h3>}
                {body && <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">{body}</p>}
                {ctaUrl && (
                  <div className="pt-1">
                    <Link
                      href={ctaUrl}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1d6ef5] text-white text-xs font-bold hover:opacity-90 transition"
                    >
                      {subtitle || (lang === 'km' ? 'ស្វែងយល់បន្ថែម' : 'Learn More')} →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          );
        }

        if (block.type === 'divider') {
          if (block.preset === 'gradient') {
            return (
              <div
                key={block.id || idx}
                style={wrapperStyle}
                className="h-1 rounded-full bg-gradient-to-r from-[#0a2558] via-[#1d6ef5] to-[#facc15] my-4"
              />
            );
          }
          return (
            <hr
              key={block.id || idx}
              style={wrapperStyle}
              className={`my-4 border-0 border-t ${block.preset === 'dashed' ? 'border-dashed border-slate-300' : 'border-slate-200'}`}
            />
          );
        }

        if (block.type === 'table') {
          const tableData = block.items?.[0] && Array.isArray(block.items[0].headers)
            ? block.items[0]
            : {
                headers: ['Program Track', 'Age Group', 'Tuition'],
                rows: [
                  ['Creative Coding', 'Ages 6–18', '$120 / term'],
                  ['Robotics & Automation', 'Ages 6–18', '$150 / term'],
                ],
              };
          return (
            <div key={block.id || idx} style={wrapperStyle} className={`space-y-2.5 my-2 ${containerPad}`}>
              {text && <h3 className={`text-lg font-extrabold text-[#0a2558] ${alignClass}`}>{text}</h3>}
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#0a2558] text-white text-xs uppercase tracking-wider">
                    <tr>
                      {(tableData.headers || []).map((h, hIdx) => (
                        <th key={hIdx} className="px-4 py-3 font-bold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {(tableData.rows || []).map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/70' : ''}>
                        {(Array.isArray(row) ? row : []).map((cell, cIdx) => (
                          <td key={cIdx} className="px-4 py-3 text-slate-700">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (block.type === 'stats') {
          const cols = Number(block.columns || 3);
          const gridClass =
            cols === 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : cols === 4
                ? 'grid-cols-2 lg:grid-cols-4'
                : 'grid-cols-1 sm:grid-cols-3';
          return (
            <div key={block.id || idx} style={wrapperStyle} className="py-2 space-y-3">
              {text && <h3 className={`text-lg font-extrabold text-[#0a2558] ${alignClass}`}>{text}</h3>}
              <div className={`grid ${gridClass} gap-4`}>
                {(block.items || []).map((st, sIdx) => (
                  <div key={sIdx} className="rounded-2xl bg-white border border-slate-200 p-5 text-center shadow-xs">
                    <div className="text-2xl sm:text-3xl font-extrabold text-[#1d6ef5]">{st.value}</div>
                    <div className="text-xs font-semibold text-slate-600 mt-1">
                      {lang === 'km' ? st.labelKm || st.labelEn : st.labelEn || st.labelKm}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        if (block.type === 'gallery') {
          const cols = Number(block.columns || 3);
          const gridClass =
            cols === 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : cols === 4
                ? 'grid-cols-2 lg:grid-cols-4'
                : 'grid-cols-1 sm:grid-cols-3';
          return (
            <div key={block.id || idx} style={wrapperStyle} className="space-y-3 my-2">
              {text && <h3 className={`text-lg font-extrabold text-[#0a2558] ${alignClass}`}>{text}</h3>}
              <div className={`grid ${gridClass} gap-4`}>
                {(block.items || []).map((it, gIdx) => {
                  const cap = lang === 'km' ? it.captionKm || it.captionEn : it.captionEn || it.captionKm;
                  return (
                    <figure key={gIdx} className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-xs">
                      {it.image && <img src={resolveMediaUrl(it.image)} alt={cap || ''} className="w-full h-48 object-cover" />}
                      {cap && <figcaption className="px-3.5 py-2.5 text-xs font-semibold text-slate-700">{cap}</figcaption>}
                    </figure>
                  );
                })}
              </div>
            </div>
          );
        }

        if (block.type === 'testimonial') {
          return (
            <blockquote key={block.id || idx} style={wrapperStyle} className="rounded-2xl border border-blue-100 bg-blue-50/50 p-6 space-y-4 my-2">
              <Quote className="w-6 h-6 text-[#1d6ef5] opacity-70" />
              <p className="text-base italic text-slate-800 leading-relaxed">“{text}”</p>
              <footer className="flex items-center gap-3">
                {block.url && <img src={resolveMediaUrl(block.url)} alt={subtitle} className="w-10 h-10 rounded-full object-cover border border-slate-200" />}
                <div>
                  <div className="text-sm font-extrabold text-[#0a2558]">{block.subtitleEn}</div>
                  {block.subtitleKm && <div className="text-xs text-slate-500">{block.subtitleKm}</div>}
                </div>
              </footer>
            </blockquote>
          );
        }

        if (block.type === 'timeline') {
          return (
            <div key={block.id || idx} style={wrapperStyle} className="space-y-3 my-2">
              {text && <h3 className={`text-lg font-extrabold text-[#0a2558] ${alignClass}`}>{text}</h3>}
              <div className="space-y-3 border-l-2 border-[#1d6ef5]/30 pl-5 ml-2">
                {(block.items || []).map((st, tIdx) => {
                  const stTitle = lang === 'km' ? st.titleKm || st.titleEn : st.titleEn || st.titleKm;
                  const stDesc = lang === 'km' ? st.descKm || st.descEn : st.descEn || st.descKm;
                  return (
                    <div key={tIdx} className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#1d6ef5] text-white text-[11px] font-bold mb-1.5">
                        {st.step || `Step ${tIdx + 1}`}
                      </span>
                      <h4 className="text-sm font-extrabold text-[#0a2558]">{stTitle}</h4>
                      {stDesc && <p className="text-xs text-slate-600 mt-1 leading-relaxed">{stDesc}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }

        if (block.type === 'team') {
          const cols = Number(block.columns || 3);
          const gridClass =
            cols === 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : cols === 4
                ? 'grid-cols-2 lg:grid-cols-4'
                : 'grid-cols-1 sm:grid-cols-3';
          return (
            <div key={block.id || idx} style={wrapperStyle} className="space-y-3 my-2">
              {text && <h3 className={`text-lg font-extrabold text-[#0a2558] ${alignClass}`}>{text}</h3>}
              <div className={`grid ${gridClass} gap-4`}>
                {(block.items || []).map((m, mIdx) => {
                  const role = lang === 'km' ? m.roleKm || m.roleEn : m.roleEn || m.roleKm;
                  return (
                    <div key={mIdx} className="rounded-2xl border border-slate-200 bg-white p-5 text-center space-y-2 shadow-xs">
                      {m.image && <img src={resolveMediaUrl(m.image)} alt={m.nameEn || ''} className="w-20 h-20 rounded-full object-cover mx-auto border-2 border-blue-100" />}
                      <div className="text-sm font-extrabold text-[#0a2558]">{m.nameEn}</div>
                      {role && <div className="text-xs font-semibold text-[#1d6ef5]">{role}</div>}
                      {m.bioEn && <p className="text-xs text-slate-600 leading-relaxed">{m.bioEn}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }

        if (block.type === 'download') {
          return (
            <div key={block.id || idx} style={wrapperStyle} className="rounded-2xl border border-slate-200 bg-slate-50 p-5 flex flex-wrap items-center justify-between gap-4 my-2">
              <div className="space-y-1 min-w-0">
                <h4 className="text-base font-extrabold text-[#0a2558]">{text}</h4>
                {body && <p className="text-xs text-slate-600">{body}</p>}
              </div>
              {block.url && (
                <a
                  href={resolveMediaUrl(block.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1d6ef5] hover:opacity-90 text-white text-xs font-bold shadow-sm"
                >
                  <FileDown className="w-4 h-4" />
                  {subtitle || (lang === 'km' ? 'ទាញយកឯកសារ' : 'Download File')}
                </a>
              )}
            </div>
          );
        }

        if (block.type === 'map') {
          return (
            <div key={block.id || idx} style={wrapperStyle} className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs my-2">
              {(text || subtitle) && (
                <div className="p-4 border-b border-slate-100 flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#1d6ef5] shrink-0" />
                  <div>
                    {text && <div className="text-sm font-extrabold text-[#0a2558]">{text}</div>}
                    {subtitle && <div className="text-xs text-slate-500">{subtitle}</div>}
                  </div>
                </div>
              )}
              {block.url && (
                <iframe
                  src={block.url}
                  title={text || 'Map'}
                  style={{ height: `${block.height || 300}px` }}
                  className="w-full border-0"
                  loading="lazy"
                />
              )}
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
