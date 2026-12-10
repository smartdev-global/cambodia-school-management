'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Image as ImageIcon, Wifi, Battery, Signal, X, Copy, Trash2, GripVertical, FileDown, MapPin } from 'lucide-react';
import { resolveMediaUrl, resolveVideoEmbed, stripDangerousHtml } from '@/lib/api';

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
  onCloneBlock = null,
  onDeleteBlock = null,
  onReorderBlock = null,
  onDropNewBlock = null,
  compact = false,
  onEditStep2 = null,
}) {
  const displayDate = dateLabel || new Date().toISOString().slice(0, 10);
  const [dragIdx, setDragIdx] = useState(null);
  const [dropIdx, setDropIdx] = useState(null);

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
                const isDropTarget = dropIdx === idx && dragIdx !== idx;
                return (
                  <div
                    key={blk.id}
                    draggable={Boolean(onReorderBlock)}
                    onDragStart={(e) => {
                      if (!onReorderBlock) return;
                      setDragIdx(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/mobile-block-index', String(idx));
                    }}
                    onDragOver={(e) => {
                      if (!onReorderBlock && !onDropNewBlock) return;
                      e.preventDefault();
                      e.stopPropagation();
                      setDropIdx(idx);
                    }}
                    onDragLeave={() => {
                      if (dropIdx === idx) setDropIdx(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const toolType = e.dataTransfer.getData('text/block-type');
                      if (toolType && onDropNewBlock) {
                        onDropNewBlock(toolType, idx);
                      } else if (dragIdx !== null && dragIdx !== idx && onReorderBlock) {
                        onReorderBlock(dragIdx, idx);
                      }
                      setDragIdx(null);
                      setDropIdx(null);
                    }}
                    onDragEnd={() => {
                      setDragIdx(null);
                      setDropIdx(null);
                    }}
                    onClick={() => onSelectBlock?.(blk.id)}
                    className={`relative rounded-xl p-2.5 transition ${onReorderBlock ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'} ${
                      isDropTarget
                        ? 'ring-2 ring-dashed ring-[#1d6ef5] bg-blue-50/40'
                        : isSelected
                          ? 'ring-2 ring-blue-500 bg-blue-50/20'
                          : 'border border-slate-100 hover:border-blue-300'
                    }`}
                  >
                    {(isSelected || onReorderBlock) && (
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                            isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {onReorderBlock && <GripVertical className="w-2.5 h-2.5 opacity-80" />}
                          {blk.type} #{idx + 1}
                        </span>
                        {isSelected && (onCloneBlock || onDeleteBlock) && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-50 border border-rose-200 px-2 py-1 shadow-md"
                          >
                            {onCloneBlock && (
                              <button
                                type="button"
                                onClick={() => onCloneBlock(blk)}
                                title="Clone block"
                                className="p-1 rounded-lg hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {onDeleteBlock && (
                              <button
                                type="button"
                                onClick={() => onDeleteBlock(blk.id)}
                                title="Delete block"
                                className="p-1 rounded-lg hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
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
              dangerouslySetInnerHTML={{ __html: stripDangerousHtml(bodyHtml) || '<p class="text-slate-400">No content yet...</p>' }}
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

  if (block.type === 'cards') {
    return (
      <div style={wrapperStyle} className="space-y-2">
        {block.textEn && <div className="text-xs font-extrabold text-[#0a2558]">{block.textEn}</div>}
        <div className="grid grid-cols-1 gap-2">
          {(block.items || []).map((card, i) => (
            <div key={i} className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-1">
              {card.imageUrl && (
                <img src={resolveMediaUrl(card.imageUrl)} alt="" className="w-full h-20 object-cover rounded-lg" />
              )}
              {card.badgeEn && (
                <span className="inline-block px-2 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[9px] font-bold">
                  {card.badgeEn}
                </span>
              )}
              <div className="text-[11px] font-bold text-[#0a2558]">{card.titleEn || 'Card Title'}</div>
              {card.descEn && <div className="text-[10px] text-slate-600 line-clamp-2">{card.descEn}</div>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === 'split') {
    return (
      <div style={wrapperStyle} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
        {block.url && <img src={resolveMediaUrl(block.url)} alt="" className="w-full h-24 object-cover rounded-lg" />}
        <div className="text-xs font-bold text-[#0a2558]">{block.textEn || 'Split Heading'}</div>
        {block.bodyEn && <div className="text-[10px] text-slate-600 line-clamp-3">{block.bodyEn}</div>}
      </div>
    );
  }

  if (block.type === 'divider') {
    return block.preset === 'gradient' ? (
      <div style={wrapperStyle} className="h-1 rounded-full bg-gradient-to-r from-[#0a2558] via-[#1d6ef5] to-[#facc15] my-2" />
    ) : (
      <hr style={wrapperStyle} className={`my-2 border-0 border-t ${block.preset === 'dashed' ? 'border-dashed border-slate-300' : 'border-slate-200'}`} />
    );
  }

  if (block.type === 'table') {
    const tableData = block.items?.[0] || { headers: ['Col 1', 'Col 2'], rows: [['Val 1', 'Val 2']] };
    return (
      <div style={wrapperStyle} className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-[10px] text-left">
          <thead className="bg-[#0a2558] text-white">
            <tr>
              {(tableData.headers || []).map((h, i) => (
                <th key={i} className="px-2 py-1 font-bold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {(tableData.rows || []).map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td key={ci} className="px-2 py-1 text-slate-700">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (block.type === 'stats') {
    return (
      <div style={wrapperStyle} className="grid grid-cols-3 gap-1.5">
        {(block.items || []).map((st, i) => (
          <div key={i} className="rounded-xl border border-slate-200 bg-white p-2 text-center">
            <div className="text-xs font-extrabold text-[#1d6ef5]">{st.value}</div>
            <div className="text-[9px] text-slate-500 truncate">{st.labelEn}</div>
          </div>
        ))}
      </div>
    );
  }

  if (block.type === 'gallery') {
    return (
      <div style={wrapperStyle} className="grid grid-cols-3 gap-1.5">
        {(block.items || []).map((it, i) => (
          <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 overflow-hidden aspect-square flex items-center justify-center">
            {it.image ? <img src={resolveMediaUrl(it.image)} alt="" className="w-full h-full object-cover" /> : <ImageIcon className="w-4 h-4 text-slate-300" />}
          </div>
        ))}
      </div>
    );
  }

  if (block.type === 'testimonial') {
    return (
      <div style={wrapperStyle} className="rounded-xl border border-slate-200 bg-blue-50/50 p-3 space-y-1.5">
        <p className="text-[11px] italic text-slate-700 leading-relaxed">“{block.textEn}”</p>
        <div className="text-[10px] font-bold text-[#0a2558]">
          {block.subtitleEn || 'Parent'} {block.subtitleKm ? `• ${block.subtitleKm}` : ''}
        </div>
      </div>
    );
  }

  if (block.type === 'timeline') {
    return (
      <div style={wrapperStyle} className="space-y-1.5">
        {(block.items || []).map((st, i) => (
          <div key={i} className="flex gap-2 items-start rounded-lg border border-slate-200 bg-white p-2">
            <span className="px-1.5 py-0.5 rounded bg-[#1d6ef5] text-white text-[9px] font-bold shrink-0">{st.step || i + 1}</span>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#0a2558]">{st.titleEn}</div>
              {st.descEn && <div className="text-[10px] text-slate-500 line-clamp-2">{st.descEn}</div>}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (block.type === 'team') {
    return (
      <div style={wrapperStyle} className="grid grid-cols-2 gap-2">
        {(block.items || []).map((m, i) => (
          <div key={i} className="rounded-xl border border-slate-200 bg-white p-2 text-center space-y-1">
            {m.image ? (
              <img src={resolveMediaUrl(m.image)} alt="" className="w-10 h-10 rounded-full object-cover mx-auto" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-slate-100 mx-auto" />
            )}
            <div className="text-[10px] font-bold text-[#0a2558] truncate">{m.nameEn}</div>
            <div className="text-[9px] text-slate-500 truncate">{m.roleEn}</div>
          </div>
        ))}
      </div>
    );
  }

  if (block.type === 'download') {
    return (
      <div style={wrapperStyle} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-[#0a2558] truncate">{block.textEn}</div>
          <div className="text-[9px] text-slate-500 truncate">{block.bodyEn}</div>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1d6ef5] text-white text-[9px] font-bold shrink-0">
          <FileDown className="w-3 h-3" /> {block.subtitleEn || 'PDF'}
        </span>
      </div>
    );
  }

  if (block.type === 'map') {
    return (
      <div style={wrapperStyle} className="rounded-xl border border-slate-200 bg-slate-100 p-3 flex items-center gap-2 text-[10px] text-slate-700">
        <MapPin className="w-4 h-4 text-[#1d6ef5] shrink-0" />
        <div className="min-w-0">
          <div className="font-bold text-[#0a2558] truncate">{block.textEn}</div>
          <div className="text-slate-500 truncate">{block.subtitleEn}</div>
        </div>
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
