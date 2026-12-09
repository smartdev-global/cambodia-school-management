'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Image as ImageIcon, Wifi, Battery, Signal, X } from 'lucide-react';
import { resolveMediaUrl, resolveVideoEmbed } from '@/lib/api';

export function MobilePhoneFrame({
  titleEn = '',
  titleKm = '',
  excerptEn = '',
  categoryLabel = 'General',
  dateLabel = '',
  coverImage = '',
  bodyHtml = '',
  blocks = null,
  selectedBlockId = null,
  onSelectBlock = null,
  compact = false,
  onEditStep2 = null,
}) {
  const displayDate = dateLabel || new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto w-[285px] sm:w-[305px] rounded-[42px] bg-[#0f172a] p-2.5 shadow-2xl border-[3px] border-slate-700/80 select-none">
      <div className="rounded-[34px] bg-white overflow-hidden flex flex-col h-[560px]">
        {/* iPhone Status Bar & Dynamic Island */}
        <div className="px-5 pt-2.5 pb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-900 bg-white shrink-0">
          <span>9:41</span>
          <div className="w-20 h-5 rounded-full bg-[#0f172a] flex items-center justify-end pr-2">
            <span className="w-2 h-2 rounded-full bg-indigo-950 border border-slate-700" />
          </div>
          <div className="flex items-center gap-1 text-slate-800">
            <Signal className="w-3 h-3" />
            <Wifi className="w-3 h-3" />
            <Battery className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* App Nav Bar */}
        <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between text-xs font-bold text-slate-900 shrink-0">
          <ArrowLeft className="w-4 h-4 text-slate-500" />
          <span>Information Details</span>
          <span className="w-4" />
        </div>

        {/* Scrollable Phone Content */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-left">
          {/* Cover Image */}
          <div className="relative rounded-2xl overflow-hidden h-36 bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#1e3a8a] flex items-center justify-center">
            {coverImage ? (
              <>
                <img
                  src={resolveMediaUrl(coverImage)}
                  alt={titleEn || 'Cover'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex flex-col justify-end p-3">
                  <div className="text-white font-bold text-xs leading-snug line-clamp-2">
                    {titleEn || 'Untitled Headline'}
                  </div>
                  <div className="text-[10px] text-slate-200 mt-0.5">{displayDate}</div>
                </div>
              </>
            ) : (
              <div className="text-center text-slate-300/80">
                <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-70" />
                <span className="text-[10px] font-medium">Cover Image Preview</span>
              </div>
            )}
          </div>

          {/* Bilingual Titles & Meta */}
          <div>
            <h4 className="font-extrabold text-sm text-slate-900 leading-snug">
              {titleEn || 'Untitled Headline'}
            </h4>
            {titleKm && (
              <p className="text-xs font-semibold text-blue-600 font-khmer mt-0.5 leading-snug">
                {titleKm}
              </p>
            )}
            {excerptEn && !compact && (
              <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed line-clamp-3">
                {excerptEn}
              </p>
            )}
            <div className="flex items-center justify-between mt-2.5">
              <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 text-[10px] font-bold">
                {categoryLabel || 'General'}
              </span>
              <span className="text-[10px] text-slate-400">{displayDate}</span>
            </div>
          </div>

          {/* Compact Step 1 Summary vs Full Content */}
          {compact ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-700">
                {blocks?.length || 0} Blocks in Visual Layout
              </span>
              {onEditStep2 && (
                <button
                  type="button"
                  onClick={onEditStep2}
                  className="text-blue-600 font-bold hover:underline"
                >
                  Edit Step 2 →
                </button>
              )}
            </div>
          ) : Array.isArray(blocks) && blocks.length > 0 ? (
            <div className="space-y-2 pt-1">
              {blocks.map((blk, idx) => {
                const isSelected = selectedBlockId === blk.id;
                return (
                  <div
                    key={blk.id}
                    onClick={() => onSelectBlock?.(blk.id)}
                    className={`rounded-xl p-2.5 transition cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-rose-500'
                        : 'border border-slate-100 hover:border-blue-300'
                    }`}
                  >
                    {isSelected && (
                      <div className="inline-block px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold uppercase mb-1">
                        {blk.type} #{idx + 1}
                      </div>
                    )}
                    <BlockRenderer block={blk} />
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              className="prose-school text-xs pt-1"
              dangerouslySetInnerHTML={{ __html: bodyHtml || '<p class="text-slate-400">No content yet...</p>' }}
            />
          )}
        </div>

        {/* Home Indicator */}
        <div className="py-2 flex justify-center bg-white shrink-0">
          <div className="w-24 h-1 rounded-full bg-slate-900" />
        </div>
      </div>
    </div>
  );
}

export function BlockRenderer({ block }) {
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
    info: 'bg-blue-50 border-l-4 border-blue-500 p-3 rounded-r-lg text-blue-950',
    quote: 'bg-rose-50 border-l-4 border-rose-500 p-3 rounded-r-lg italic text-rose-950',
    tip: 'bg-emerald-50 border-l-4 border-emerald-500 p-3 rounded-r-lg text-emerald-950',
    warning: 'bg-amber-50 border-l-4 border-amber-500 p-3 rounded-r-lg text-amber-950',
    dark: 'bg-slate-900 text-white p-3 rounded-lg',
  }[block.preset || 'none'];

  const containerPad =
    block.containerMode === 'compact'
      ? 'p-1.5'
      : block.containerMode === 'boxed'
        ? 'p-3.5 border border-slate-200 rounded-xl shadow-xs'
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
    paddingLeft: block.accentBarColor ? '10px' : undefined,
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
      <div className={alignClass} style={wrapperStyle}>
        <span
          className="inline-block px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-sm"
          style={block.color ? { backgroundColor: block.color } : undefined}
        >
          {block.textEn || 'Button Label'} →
        </span>
      </div>
    );
  }

  if (block.type === 'link') {
    return (
      <div className={alignClass} style={wrapperStyle}>
        <span className="text-xs font-bold text-[#1d6ef5] underline" style={textStyle}>
          {block.textEn || 'Link Label'}
        </span>
      </div>
    );
  }

  if (block.type === 'image') {
    return (
      <div style={wrapperStyle}>
        {block.url ? (
          <img
            src={resolveMediaUrl(block.url)}
            alt={block.textEn || ''}
            className="w-full h-32 object-cover rounded-lg"
          />
        ) : (
          <div className="w-full h-24 rounded-lg bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400">
            Select an image in the Inspector
          </div>
        )}
      </div>
    );
  }

  if (block.type === 'video') {
    const embed = resolveVideoEmbed(block.url);
    return (
      <div style={wrapperStyle}>
        {block.url ? (
          embed.kind === 'video' ? (
            <video src={embed.src} controls className="w-full h-36 rounded-lg bg-black" />
          ) : (
            <iframe
              src={embed.src}
              title={block.textEn || 'Video'}
              className="w-full h-36 rounded-lg"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          )
        ) : (
          <div className="w-full h-24 rounded-lg bg-slate-900 text-slate-300 flex items-center justify-center text-[10px]">
            Video Embed Preview
          </div>
        )}
      </div>
    );
  }

  if (block.type === 'accordion') {
    return (
      <div style={wrapperStyle} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1">
        <div className="text-xs font-bold text-[#0a2558]">{block.textEn || 'Accordion Question'}</div>
        <div className="text-[11px] text-slate-600">{block.bodyEn || 'Accordion answer content...'}</div>
      </div>
    );
  }

  if (block.type === 'advertising') {
    return (
      <div style={wrapperStyle} className="rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5] text-white p-3.5 space-y-1.5">
        <div className="text-xs font-extrabold">{block.textEn || 'Promo Title'}</div>
        {block.subtitleEn && <div className="text-[10px] text-blue-100">{block.subtitleEn}</div>}
        <span className="inline-block px-3 py-1 rounded-full bg-[#facc15] text-[#0a2558] text-[10px] font-extrabold">
          Learn More →
        </span>
      </div>
    );
  }

  if (block.type === 'bullet') {
    const lines = (block.textEn || 'List item').split('\n').filter(Boolean);
    return (
      <ul className={`list-disc pl-4 space-y-1 text-xs text-slate-700 ${alignClass} ${containerPad}`} style={{ ...wrapperStyle, ...textStyle }}>
        {lines.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    );
  }

  if (['h1', 'h2', 'h3', 'h4', 'h5'].includes(block.type)) {
    const size =
      block.type === 'h1'
        ? 'text-base font-extrabold'
        : block.type === 'h2'
          ? 'text-sm font-bold'
          : block.type === 'h3'
            ? 'text-xs font-bold'
            : 'text-[11px] font-bold uppercase tracking-wide';
    return (
      <div className={`${size} text-slate-900 ${alignClass} ${presetClasses} ${containerPad}`} style={{ ...wrapperStyle, ...textStyle }}>
        {block.textEn || 'Heading Text'}
      </div>
    );
  }

  return (
    <div className={`text-xs text-slate-700 leading-relaxed ${alignClass} ${presetClasses} ${containerPad}`} style={{ ...wrapperStyle, ...textStyle }}>
      {block.textEn || 'Paragraph content...'}
    </div>
  );
}

export function MobilePreviewModal({ open, title = 'Content Preview', onClose, ...frameProps }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93, y: 12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-[#0a2558]">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <MobilePhoneFrame {...frameProps} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
