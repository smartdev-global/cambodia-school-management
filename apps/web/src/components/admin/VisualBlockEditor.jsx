'use client';

import { useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  ArrowUp,
  ArrowDown,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Copy,
  RotateCcw,
  Trash2,
  List,
  Image as ImageIcon,
  Link as LinkIcon,
  Type,
  Smartphone,
  Monitor,
  MousePointerClick,
  Video,
  ListCollapse,
  Megaphone,
  Minus,
  Plus,
} from 'lucide-react';
import { MobilePhoneFrame, BlockRenderer } from './MobilePreviewFrame';
import { ImageUploadField } from './ImageUploadField';
import { resolveMediaUrl } from '@/lib/api';

const BLOCK_TOOLS = [
  { type: 'content', label: 'Content', badge: 'C', icon: Type },
  { type: 'bullet', label: 'Bullet', badge: '•', icon: List },
  { type: 'button', label: 'Button', badge: 'B', icon: MousePointerClick },
  { type: 'h1', label: 'H1', badge: 'H1', textIcon: 'H₁' },
  { type: 'h2', label: 'H2', badge: 'H2', textIcon: 'H₂' },
  { type: 'h3', label: 'H3', badge: 'H3', textIcon: 'H₃' },
  { type: 'h4', label: 'H4', badge: 'H4', textIcon: 'H₄' },
  { type: 'h5', label: 'H5', badge: 'H5', textIcon: 'H₅' },
  { type: 'link', label: 'Link', badge: 'L', icon: LinkIcon },
  { type: 'image', label: 'Image', badge: 'I', icon: ImageIcon },
  { type: 'video', label: 'Video', badge: 'V', icon: Video },
  { type: 'accordion', label: 'Accordion', badge: 'A', icon: ListCollapse },
  { type: 'advertising', label: 'Advertising', badge: 'AD', icon: Megaphone },
];

const TEXT_COLORS = ['#0f172a', '#334155', '#64748b', '#e11d48', '#2563eb', '#10b981', '#d97706', '#6d4aff'];
const BG_FILLS = ['', '#f8fafc', '#eff6ff', '#fff1f2', '#ecfdf5', '#fefce8', '#0f172a'];
const ACCENT_BARS = ['', '#e11d48', '#2563eb', '#10b981', '#d97706', '#0f172a'];

const CALLOUT_PRESETS = [
  { id: 'none', label: 'None', dot: 'bg-slate-400' },
  { id: 'info', label: 'Info Box', dot: 'bg-blue-600' },
  { id: 'quote', label: 'Quote Callout', dot: 'bg-rose-600' },
  { id: 'tip', label: 'Pro Tip', dot: 'bg-emerald-600' },
  { id: 'warning', label: 'Warning Note', dot: 'bg-amber-600' },
  { id: 'dark', label: 'Dark Card', dot: 'bg-slate-900' },
];

export function createBlock(type = 'content', overrides = {}) {
  const defaults = {
    content: { textEn: 'Enter paragraph content here. Customize typography, alignment, and spacing from the right inspector panel.', textKm: '' },
    bullet: { textEn: 'First key point\nSecond key point', textKm: '' },
    button: { textEn: 'Request More Information', textKm: 'ស្នើសុំព័ត៌មានបន្ថែម', url: '/admissions' },
    h1: { textEn: 'Main Section Heading', textKm: '' },
    h2: { textEn: 'Subheading Title', textKm: '' },
    h3: { textEn: 'Section Heading', textKm: '' },
    h4: { textEn: 'Topic Heading', textKm: '' },
    h5: { textEn: 'Small Label Heading', textKm: '' },
    link: { textEn: 'Visit Resource →', textKm: 'មើលឯកសារ →', url: '/' },
    image: { textEn: 'Campus photo caption', textKm: '', url: '' },
    video: { textEn: 'Campus Video Tour', textKm: '', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
    accordion: {
      textEn: 'What are the admission requirements?',
      textKm: 'តើមានលក្ខខណ្ឌចុះឈ្មោះអ្វីខ្លះ?',
      bodyEn: 'Students need a completed application form, birth certificate copy, and previous academic transcript.',
      bodyKm: 'សិស្សត្រូវមានពាក្យស្នើសុំចូលរៀន សំបុត្រកំណើត និងព្រឹត្តិបត្រពិន្ទុ។',
    },
    advertising: {
      textEn: '2026–2027 Admissions Now Open',
      textKm: 'ការចុះឈ្មោះឆ្នាំសិក្សា ២០២៦–២០២៧ បើកហើយ',
      subtitleEn: 'Limited scholarship seats available for STEM & Bilingual Programs.',
      subtitleKm: 'មានអាហារូបករណ៍ពិសេសសម្រាប់សិស្សពូកែ។',
      url: '/admissions',
    },
  }[type] || { textEn: '' };

  return {
    id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    align: 'left',
    preset: 'none',
    color: '',
    bgColor: '',
    accentBarColor: '',
    containerMode: 'normal',
    fontSize: '',
    lineHeight: '',
    letterSpacing: '',
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false,
    marginTop: 0,
    marginBottom: 8,
    marginLeft: 0,
    marginRight: 0,
    width: 0,
    height: 0,
    url: '',
    bodyEn: '',
    bodyKm: '',
    subtitleEn: '',
    subtitleKm: '',
    ...defaults,
    ...overrides,
  };
}

export function htmlToInitialBlocks(htmlEn = '', htmlKm = '') {
  const strip = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const cleanEn = strip(htmlEn);
  const cleanKm = strip(htmlKm);
  if (!cleanEn && !cleanKm) {
    return [createBlock('content')];
  }
  return [createBlock('content', { textEn: cleanEn || 'Content', textKm: cleanKm })];
}

export function blocksToBilingualHtml(blocks = []) {
  const renderLang = (langKey) =>
    blocks
      .map((b) => {
        const text = (langKey === 'km' && b.textKm ? b.textKm : b.textEn) || '';
        const esc = text
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        if (b.type === 'h1') return `<h1>${esc}</h1>`;
        if (b.type === 'h2') return `<h2>${esc}</h2>`;
        if (b.type === 'h3') return `<h3>${esc}</h3>`;
        if (b.type === 'h4') return `<h4>${esc}</h4>`;
        if (b.type === 'h5') return `<h5>${esc}</h5>`;
        if (b.type === 'bullet') {
          const items = esc.split('\n').filter(Boolean).map((l) => `<li>${l}</li>`).join('');
          return `<ul>${items}</ul>`;
        }
        if (b.type === 'image' && b.url) {
          return `<figure><img src="${b.url}" alt="${esc}" /></figure>`;
        }
        if (b.type === 'accordion') {
          const body = (langKey === 'km' && b.bodyKm ? b.bodyKm : b.bodyEn) || '';
          return `<div><h4>${esc}</h4><p>${body}</p></div>`;
        }
        if (b.type === 'advertising') {
          const sub = (langKey === 'km' && b.subtitleKm ? b.subtitleKm : b.subtitleEn) || '';
          return `<div><h3>${esc}</h3><p>${sub}</p><p><a href="${b.url || '/admissions'}"><strong>Learn More</strong></a></p></div>`;
        }
        if (b.type === 'button' || b.type === 'link') {
          return `<p><a href="${b.url || '#'}"><strong>${esc}</strong></a></p>`;
        }
        return `<p>${esc.replace(/\n/g, '<br/>')}</p>`;
      })
      .join('\n');

  return {
    en: renderLang('en'),
    km: renderLang('km'),
  };
}

function NumberStepper({ label, value = 0, onChange, step = 4, min = 0, max = 400 }) {
  return (
    <div>
      <span className="block text-[10px] font-semibold text-slate-500 mb-1">{label}</span>
      <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, Number(value || 0) - step))}
          className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-200/70 transition"
        >
          <Minus className="w-3 h-3" />
        </button>
        <input
          type="number"
          value={value ?? 0}
          onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value || 0))))}
          className="w-full text-center text-xs font-bold text-slate-800 bg-transparent focus:outline-none py-1"
        />
        <button
          type="button"
          onClick={() => onChange(Math.min(max, Number(value || 0) + step))}
          className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-200/70 transition"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

export function VisualBlockEditor({
  blocks,
  onChange,
  titleEn,
  titleKm,
  excerptEn,
  categoryLabel,
  coverImage,
}) {
  const [selectedId, setSelectedId] = useState(blocks[0]?.id || null);
  const [previewMode, setPreviewMode] = useState('mobile');

  const activeIndex = blocks.findIndex((b) => b.id === selectedId);
  const resolvedIndex = activeIndex >= 0 ? activeIndex : 0;
  const activeBlock = blocks[resolvedIndex] || null;

  const updateBlock = (id, patch) => {
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const addBlock = (type) => {
    const nb = createBlock(type);
    onChange([...blocks, nb]);
    setSelectedId(nb.id);
  };

  const moveBlock = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    onChange(copy);
  };

  const removeBlock = (id) => {
    const next = blocks.filter((b) => b.id !== id);
    onChange(next);
    if (selectedId === id) setSelectedId(next[0]?.id || null);
  };

  const cloneBlock = (blk) => {
    const copy = { ...blk, id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
    const idx = blocks.findIndex((b) => b.id === blk.id);
    const next = [...blocks];
    next.splice(idx + 1, 0, copy);
    onChange(next);
    setSelectedId(copy.id);
  };

  const resetBlockStyle = (blk) => {
    updateBlock(blk.id, {
      align: 'left',
      preset: 'none',
      color: '',
      bgColor: '',
      accentBarColor: '',
      containerMode: 'normal',
      fontSize: '',
      lineHeight: '',
      letterSpacing: '',
      bold: false,
      italic: false,
      underline: false,
      strikethrough: false,
      marginTop: 0,
      marginBottom: 8,
      marginLeft: 0,
      marginRight: 0,
      width: 0,
      height: 0,
    });
  };

  const transformText = (mode) => {
    if (!activeBlock) return;
    const raw = activeBlock.textEn || '';
    let next = raw;
    if (mode === 'upper') next = raw.toUpperCase();
    else if (mode === 'lower') next = raw.toLowerCase();
    else if (mode === 'title') next = raw.replace(/\b\w/g, (c) => c.toUpperCase());
    else if (mode === 'clean') next = raw.replace(/#/g, '').replace(/\s+/g, ' ').trim();
    updateBlock(activeBlock.id, { textEn: next });
  };

  const wordsCount = (activeBlock?.textEn || '').trim()
    ? (activeBlock?.textEn || '').trim().split(/\s+/).length
    : 0;
  const charsCount = (activeBlock?.textEn || '').length;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* LEFT PANEL: LAYOUT & TOOLBAR */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          const toolType = e.dataTransfer.getData('text/block-type');
          if (toolType) addBlock(toolType);
        }}
        className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-4 space-y-5 shadow-sm"
      >
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Layout</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
              {blocks.length} Blocks
            </span>
          </div>
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {blocks.map((b, idx) => {
              const toolMeta = BLOCK_TOOLS.find((t) => t.type === b.type);
              const isSelected = activeBlock?.id === b.id;
              return (
                <div
                  key={b.id}
                  onClick={() => setSelectedId(b.id)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs cursor-pointer transition ${
                    isSelected
                      ? 'border-rose-300 bg-rose-50/70 text-rose-900 font-semibold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-md text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {toolMeta?.badge || 'B'}
                    </span>
                    <span className="truncate capitalize">
                      {b.type}: {b.textEn?.slice(0, 18) || 'Untitled'}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveBlock(idx, -1); }} className="p-0.5 hover:text-blue-600">
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveBlock(idx, 1); }} className="p-0.5 hover:text-blue-600">
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); removeBlock(b.id); }} className="p-0.5 hover:text-rose-600">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Toolbar</span>
            <span className="text-[10px] text-slate-400">Drag or click to add</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {BLOCK_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.type}
                  type="button"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/block-type', tool.type)}
                  onClick={() => addBlock(tool.type)}
                  className="flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl border border-slate-200 hover:border-[#1d6ef5] hover:bg-blue-50/50 text-slate-700 hover:text-[#1d6ef5] transition cursor-grab active:cursor-grabbing"
                >
                  {Icon ? <Icon className="w-4 h-4" /> : <span className="text-xs font-extrabold">{tool.textIcon}</span>}
                  <span className="text-[10px] font-semibold">{tool.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* CENTER PANEL: MOBILE FRAME / WEB ARTICLE PREVIEW */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          const toolType = e.dataTransfer.getData('text/block-type');
          if (toolType) addBlock(toolType);
        }}
        className="xl:col-span-5 flex flex-col items-center space-y-4"
      >
        <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setPreviewMode('mobile')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              previewMode === 'mobile' ? 'bg-[#0a2558] text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" /> Mobile Frame
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('web')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              previewMode === 'web' ? 'bg-[#0a2558] text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" /> Web Article
          </button>
        </div>

        {previewMode === 'mobile' ? (
          <MobilePhoneFrame
            titleEn={titleEn}
            titleKm={titleKm}
            excerptEn={excerptEn}
            categoryLabel={categoryLabel}
            coverImage={coverImage}
            blocks={blocks}
            selectedBlockId={activeBlock?.id}
            onSelectBlock={setSelectedId}
          />
        ) : (
          <div className="w-full bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 max-h-[620px] overflow-y-auto">
            {coverImage && (
              <img src={resolveMediaUrl(coverImage)} alt="" className="w-full h-48 object-cover rounded-xl" />
            )}
            <h2 className="text-xl font-extrabold text-[#0a2558]">{titleEn || 'Untitled Headline'}</h2>
            {titleKm && <p className="text-sm font-semibold text-[#1d6ef5] font-khmer">{titleKm}</p>}
            <div className="space-y-2.5 pt-2">
              {blocks.map((blk) => (
                <div
                  key={blk.id}
                  onClick={() => setSelectedId(blk.id)}
                  className={`rounded-xl p-2 cursor-pointer transition ${
                    activeBlock?.id === blk.id ? 'ring-2 ring-rose-500 bg-rose-50/30' : 'hover:bg-slate-50'
                  }`}
                >
                  <BlockRenderer block={blk} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT PANEL: ACTIVE BLOCK INSPECTOR */}
      <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm max-h-[680px] overflow-y-auto">
        {!activeBlock ? (
          <p className="text-xs text-slate-500 py-10 text-center">Select or add a block to edit its properties.</p>
        ) : (
          <>
            {/* Inspector Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">
                  Active Block Inspector • #{resolvedIndex + 1} / {blocks.length}
                </div>
                <div className="text-sm font-bold text-[#0a2558] capitalize mt-0.5">{activeBlock.type} Block</div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => cloneBlock(activeBlock)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold hover:bg-slate-50"
                  title="Clone block"
                >
                  <Copy className="w-3 h-3" /> Clone
                </button>
                <button
                  type="button"
                  onClick={() => resetBlockStyle(activeBlock)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                  title="Reset styles"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => removeBlock(activeBlock.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-[11px] font-semibold hover:bg-rose-100"
                >
                  <Trash2 className="w-3 h-3" /> Remove
                </button>
              </div>
            </div>

            {/* Block Type Switcher + Move Up/Down */}
            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 shrink-0">Block Type:</span>
              <select
                value={activeBlock.type}
                onChange={(e) => updateBlock(activeBlock.id, { type: e.target.value })}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
              >
                {BLOCK_TOOLS.map((t) => (
                  <option key={t.type} value={t.type}>
                    {t.label} ({t.type.toUpperCase()})
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => moveBlock(resolvedIndex, -1)} className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100">
                <ArrowUp className="w-3 h-3" />
              </button>
              <button type="button" onClick={() => moveBlock(resolvedIndex, 1)} className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100">
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>

            {/* Block Text Content + Case Transforms */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">Block Text Content (EN)</label>
                <span className="text-[10px] text-slate-400">
                  {wordsCount} words • {charsCount} chars
                </span>
              </div>
              <textarea
                rows={3}
                value={activeBlock.textEn || ''}
                onChange={(e) => updateBlock(activeBlock.id, { textEn: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {[
                  { id: 'upper', label: 'AA' },
                  { id: 'title', label: 'Aa' },
                  { id: 'lower', label: 'aa' },
                  { id: 'clean', label: 'Clean #' },
                ].map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => transformText(tr.id)}
                    className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[10px] font-bold text-slate-700"
                  >
                    {tr.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Khmer Translation */}
            <div>
              <label className="block text-xs font-bold text-[#1d6ef5] mb-1">Khmer Translation (Optional)</label>
              <textarea
                rows={2}
                value={activeBlock.textKm || ''}
                onChange={(e) => updateBlock(activeBlock.id, { textKm: e.target.value })}
                placeholder="បន្ថែមអត្ថបទភាសាខ្មែរសម្រាប់ប្លុកនេះ..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-khmer focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
              />
            </div>

            {/* Type-Specific Controls */}
            {activeBlock.type === 'image' && (
              <ImageUploadField
                label="Block Image"
                folder="contents"
                value={activeBlock.url || ''}
                onChange={(url) => updateBlock(activeBlock.id, { url })}
              />
            )}

            {(activeBlock.type === 'button' || activeBlock.type === 'link' || activeBlock.type === 'video' || activeBlock.type === 'advertising') && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {activeBlock.type === 'video' ? 'Video Embed URL (YouTube / Vimeo)' : 'Target URL'}
                </label>
                <input
                  type="text"
                  value={activeBlock.url || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { url: e.target.value })}
                  placeholder={activeBlock.type === 'video' ? 'https://www.youtube.com/embed/...' : '/admissions'}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
                />
              </div>
            )}

            {activeBlock.type === 'accordion' && (
              <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block text-xs font-bold text-slate-700">Accordion Answer / Content (EN)</label>
                <textarea
                  rows={2}
                  value={activeBlock.bodyEn || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { bodyEn: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                />
                <label className="block text-xs font-bold text-[#1d6ef5]">Accordion Answer (KM)</label>
                <textarea
                  rows={2}
                  value={activeBlock.bodyKm || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { bodyKm: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-khmer bg-white"
                />
              </div>
            )}

            {activeBlock.type === 'advertising' && (
              <div className="space-y-2 p-3 rounded-xl bg-blue-50/60 border border-blue-200">
                <label className="block text-xs font-bold text-[#0a2558]">Promo Subtitle (EN)</label>
                <input
                  type="text"
                  value={activeBlock.subtitleEn || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { subtitleEn: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                />
                <label className="block text-xs font-bold text-[#1d6ef5]">Promo Subtitle (KM)</label>
                <input
                  type="text"
                  value={activeBlock.subtitleKm || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { subtitleKm: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-khmer bg-white"
                />
              </div>
            )}

            {/* Text Style */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-bold text-slate-700">Text Style</label>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'underline', icon: Underline },
                  { key: 'strikethrough', icon: Strikethrough },
                  { key: 'italic', icon: Italic },
                  { key: 'bold', icon: Bold },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => updateBlock(activeBlock.id, { [s.key]: !activeBlock[s.key] })}
                      className={`p-2 rounded-lg border text-xs transition ${
                        activeBlock[s.key]
                          ? 'bg-[#0a2558] text-white border-[#0a2558]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
                <select
                  value={activeBlock.fontSize || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { fontSize: e.target.value })}
                  className="flex-1 min-w-[100px] rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
                >
                  <option value="">Font Size</option>
                  {['12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px'].map((sz) => (
                    <option key={sz} value={sz}>{sz}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-[10px] font-semibold text-slate-500 mb-1">Line Height</span>
                  <select
                    value={activeBlock.lineHeight || ''}
                    onChange={(e) => updateBlock(activeBlock.id, { lineHeight: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="">Default</option>
                    <option value="1.25">Tight (1.25)</option>
                    <option value="1.5">Normal (1.5)</option>
                    <option value="1.75">Relaxed (1.75)</option>
                    <option value="2">Loose (2.0)</option>
                  </select>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold text-slate-500 mb-1">Letter Spacing</span>
                  <select
                    value={activeBlock.letterSpacing || ''}
                    onChange={(e) => updateBlock(activeBlock.id, { letterSpacing: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="">Normal</option>
                    <option value="-0.02em">Tight</option>
                    <option value="0.04em">Wide</option>
                    <option value="0.08em">Wider</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-semibold text-slate-500 mb-1.5">Text Color</span>
                <div className="flex flex-wrap items-center gap-2">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateBlock(activeBlock.id, { color: c })}
                      style={{ backgroundColor: c }}
                      className={`w-6 h-6 rounded-full border-2 transition ${
                        activeBlock.color === c ? 'border-slate-900 scale-110' : 'border-white shadow-sm'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={activeBlock.color || '#0f172a'}
                    onChange={(e) => updateBlock(activeBlock.id, { color: e.target.value })}
                    className="w-6 h-6 rounded border border-slate-200 cursor-pointer"
                    title="Custom color"
                  />
                </div>
              </div>
            </div>

            {/* Alignment */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">Alignment</label>
              <div className="inline-flex gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
                {[
                  { key: 'left', icon: AlignLeft },
                  { key: 'center', icon: AlignCenter },
                  { key: 'right', icon: AlignRight },
                  { key: 'justify', icon: AlignJustify },
                ].map((a) => {
                  const Icon = a.icon;
                  return (
                    <button
                      key={a.key}
                      type="button"
                      onClick={() => updateBlock(activeBlock.id, { align: a.key })}
                      className={`p-2 rounded-lg text-xs transition ${
                        activeBlock.align === a.key
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Container Fill + Presets */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-700">Container Fill</label>
                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[10px] font-bold">
                  {['compact', 'normal', 'boxed'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updateBlock(activeBlock.id, { containerMode: m })}
                      className={`px-2 py-0.5 rounded-md capitalize transition ${
                        (activeBlock.containerMode || 'normal') === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-semibold text-slate-500 mb-1.5">Callout &amp; Highlight Preset</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {CALLOUT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updateBlock(activeBlock.id, { preset: p.id })}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[10px] font-semibold transition ${
                        (activeBlock.preset || 'none') === p.id
                          ? 'border-[#1d6ef5] bg-blue-50 text-[#1d6ef5]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${p.dot}`} />
                      <span className="truncate">{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-slate-600">Background Fill</span>
                  <div className="flex gap-1.5">
                    {BG_FILLS.map((bg, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => updateBlock(activeBlock.id, { bgColor: bg })}
                        style={{ backgroundColor: bg || '#ffffff' }}
                        className={`w-5 h-5 rounded-md border ${
                          (activeBlock.bgColor || '') === bg ? 'border-rose-500 ring-1 ring-rose-300' : 'border-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-slate-600">Left Accent Quote Bar</span>
                  <div className="flex gap-1.5">
                    {ACCENT_BARS.map((bar, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => updateBlock(activeBlock.id, { accentBarColor: bar })}
                        style={{ backgroundColor: bar || '#ffffff' }}
                        className={`w-5 h-5 rounded-md border ${
                          (activeBlock.accentBarColor || '') === bar ? 'border-rose-500 ring-1 ring-rose-300' : 'border-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Spacing & Dimensions */}
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
              <NumberStepper label="Top (px)" value={activeBlock.marginTop} onChange={(v) => updateBlock(activeBlock.id, { marginTop: v })} />
              <NumberStepper label="Bottom (px)" value={activeBlock.marginBottom} onChange={(v) => updateBlock(activeBlock.id, { marginBottom: v })} />
              <NumberStepper label="Left (px)" value={activeBlock.marginLeft} onChange={(v) => updateBlock(activeBlock.id, { marginLeft: v })} />
              <NumberStepper label="Right (px)" value={activeBlock.marginRight} onChange={(v) => updateBlock(activeBlock.id, { marginRight: v })} />
              <NumberStepper label="Height (px, 0=auto)" value={activeBlock.height} step={10} max={800} onChange={(v) => updateBlock(activeBlock.id, { height: v })} />
              <NumberStepper label="Width (px, 0=auto)" value={activeBlock.width} step={10} max={800} onChange={(v) => updateBlock(activeBlock.id, { width: v })} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
