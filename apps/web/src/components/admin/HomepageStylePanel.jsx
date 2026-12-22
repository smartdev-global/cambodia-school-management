'use client';

import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  RotateCcw,
  Minus,
  Plus,
  Type,
  Paintbrush,
} from 'lucide-react';

export const DEFAULT_SECTION_STYLE = {
  bold: false,
  italic: false,
  underline: false,
  strikethrough: false,
  fontSize: '',
  lineHeight: '',
  letterSpacing: '',
  textColor: '',
  textAlign: '',
  bgFill: '',
  accentBarColor: '',
  paddingTop: 0,
  paddingBottom: 0,
  paddingLeft: 0,
  paddingRight: 0,
  heightPx: 0,
  widthPx: 0,
};

const TEXT_COLORS = [
  { label: 'Default', value: '' },
  { label: 'Navy', value: '#0f172a' },
  { label: 'Slate', value: '#334155' },
  { label: 'Muted', value: '#64748b' },
  { label: 'Crimson', value: '#e11d48' },
  { label: 'Blue', value: '#2563eb' },
  { label: 'Emerald', value: '#059669' },
  { label: 'Amber', value: '#d97706' },
  { label: 'Violet', value: '#7c3aed' },
];

const BG_FILLS = [
  { label: 'None', value: '', preview: '#ffffff' },
  { label: 'Slate', value: '#f8fafc', preview: '#f8fafc' },
  { label: 'Blue Tint', value: '#eff6ff', preview: '#eff6ff' },
  { label: 'Rose Tint', value: '#fff1f2', preview: '#fff1f2' },
  { label: 'Mint Tint', value: '#ecfdf5', preview: '#ecfdf5' },
  { label: 'Amber Tint', value: '#fffbeb', preview: '#fffbeb' },
  { label: 'Dark Navy', value: '#0f172a', preview: '#0f172a' },
];

const ACCENT_BARS = [
  { label: 'None', value: '', preview: '#ffffff' },
  { label: 'Crimson', value: '#e11d48', preview: '#e11d48' },
  { label: 'Blue', value: '#2563eb', preview: '#2563eb' },
  { label: 'Emerald', value: '#059669', preview: '#059669' },
  { label: 'Amber', value: '#d97706', preview: '#d97706' },
  { label: 'Dark Navy', value: '#0f172a', preview: '#0f172a' },
];

export function buildSectionPreviewStyle(secStyle) {
  if (!secStyle || typeof secStyle !== 'object') return {};
  const s = {};
  if (secStyle.bold) s.fontWeight = 700;
  if (secStyle.italic) s.fontStyle = 'italic';
  const deco = [secStyle.underline ? 'underline' : '', secStyle.strikethrough ? 'line-through' : ''].filter(Boolean).join(' ');
  if (deco) s.textDecoration = deco;
  if (secStyle.fontSize) s.fontSize = secStyle.fontSize;
  if (secStyle.lineHeight) s.lineHeight = secStyle.lineHeight;
  if (secStyle.letterSpacing) s.letterSpacing = secStyle.letterSpacing;
  if (secStyle.textColor) s.color = secStyle.textColor;
  if (secStyle.textAlign) s.textAlign = secStyle.textAlign;
  if (secStyle.bgFill) {
    s.backgroundColor = secStyle.bgFill;
    s.borderRadius = '12px';
  }
  if (secStyle.accentBarColor) {
    s.borderLeft = `4px solid ${secStyle.accentBarColor}`;
    if (!secStyle.paddingLeft) s.paddingLeft = '14px';
  }
  if (Number(secStyle.paddingTop) > 0) s.paddingTop = `${secStyle.paddingTop}px`;
  if (Number(secStyle.paddingBottom) > 0) s.paddingBottom = `${secStyle.paddingBottom}px`;
  if (Number(secStyle.paddingLeft) > 0) s.paddingLeft = `${secStyle.paddingLeft}px`;
  if (Number(secStyle.paddingRight) > 0) s.paddingRight = `${secStyle.paddingRight}px`;
  if (Number(secStyle.heightPx) > 0) s.minHeight = `${secStyle.heightPx}px`;
  if (Number(secStyle.widthPx) > 0) {
    s.maxWidth = `${secStyle.widthPx}px`;
    s.width = '100%';
  }
  return s;
}

function StepperField({ label, value = 0, step = 4, onChange }) {
  const num = Number(value) || 0;
  const update = (next) => onChange(Math.max(0, Math.min(2000, Number(next) || 0)));
  return (
    <div>
      <label className="block text-[11px] font-semibold text-slate-600 mb-1">{label}</label>
      <div className="flex items-center rounded-xl border border-slate-300 bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => update(num - step)}
          className="px-2.5 py-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
          aria-label={`Decrease ${label}`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <input
          type="number"
          min={0}
          max={2000}
          value={num}
          onChange={(e) => update(e.target.value)}
          className="w-full text-center text-xs font-bold text-slate-800 py-1.5 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          onClick={() => update(num + step)}
          className="px-2.5 py-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
          aria-label={`Increase ${label}`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function HomepageStylePanel({ value, onChange }) {
  const style = { ...DEFAULT_SECTION_STYLE, ...(value || {}) };
  const patch = (updates) => onChange({ ...style, ...updates });

  return (
    <div className="space-y-4">
      {/* TEXT STYLE & TYPOGRAPHY (Pic 1) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0a2558]">
            <Type className="w-4 h-4 text-[#1d6ef5]" />
            Text Style &amp; Typography
          </div>
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_SECTION_STYLE })}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset Style
          </button>
        </div>

        {/* U / S / I / B + Font Size */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'underline', icon: Underline, label: 'Underline' },
            { key: 'strikethrough', icon: Strikethrough, label: 'Strikethrough' },
            { key: 'italic', icon: Italic, label: 'Italic' },
            { key: 'bold', icon: Bold, label: 'Bold' },
          ].map((btn) => {
            const Icon = btn.icon;
            const active = Boolean(style[btn.key]);
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => patch({ [btn.key]: !active })}
                title={btn.label}
                className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center transition cursor-pointer ${
                  active
                    ? 'bg-[#0a2558] text-white border-[#0a2558] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}

          <select
            value={style.fontSize}
            onChange={(e) => patch({ fontSize: e.target.value })}
            aria-label="Font Size"
            className="flex-1 min-w-[140px] h-9 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <option value="">Font Size (Default)</option>
            <option value="12px">12px — Extra Small</option>
            <option value="13px">13px — Small</option>
            <option value="14px">14px — Normal</option>
            <option value="15px">15px — Medium</option>
            <option value="16px">16px — Base</option>
            <option value="18px">18px — Large</option>
            <option value="20px">20px — XL</option>
            <option value="24px">24px — 2XL</option>
          </select>
        </div>

        {/* Line Height + Letter Spacing */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Line Height</label>
            <select
              value={style.lineHeight}
              onChange={(e) => patch({ lineHeight: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <option value="">Default</option>
              <option value="1.25">Tight (1.25)</option>
              <option value="1.5">Normal (1.5)</option>
              <option value="1.75">Relaxed (1.75)</option>
              <option value="2">Loose (2.0)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Letter Spacing</label>
            <select
              value={style.letterSpacing}
              onChange={(e) => patch({ letterSpacing: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <option value="">Normal</option>
              <option value="-0.02em">Tight (-0.02em)</option>
              <option value="0.02em">Slightly Wide (0.02em)</option>
              <option value="0.05em">Wide (0.05em)</option>
              <option value="0.1em">Extra Wide (0.1em)</option>
            </select>
          </div>
        </div>

        {/* Text Color */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">Text Color</label>
          <div className="flex flex-wrap items-center gap-2">
            {TEXT_COLORS.map((c) => {
              const active = style.textColor === c.value;
              return (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => patch({ textColor: c.value })}
                  title={c.label}
                  style={{ backgroundColor: c.value || '#ffffff' }}
                  className={`w-7 h-7 rounded-full border transition cursor-pointer ${
                    active ? 'ring-2 ring-offset-2 ring-[#1d6ef5] border-[#1d6ef5]' : 'border-slate-300 hover:scale-105'
                  }`}
                >
                  {!c.value && <span className="text-[10px] font-bold text-slate-400">×</span>}
                </button>
              );
            })}
            <label
              title="Custom Color"
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-300 bg-slate-50 text-[11px] font-semibold text-slate-600 cursor-pointer hover:bg-slate-100"
            >
              <input
                type="color"
                value={style.textColor || '#0f172a'}
                onChange={(e) => patch({ textColor: e.target.value })}
                className="w-4 h-4 border-0 p-0 bg-transparent cursor-pointer"
              />
              Custom
            </label>
          </div>
        </div>

        {/* Text Alignment */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">Alignment</label>
          <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1 gap-1">
            {[
              { val: 'left', icon: AlignLeft, label: 'Left' },
              { val: 'center', icon: AlignCenter, label: 'Center' },
              { val: 'right', icon: AlignRight, label: 'Right' },
              { val: 'justify', icon: AlignJustify, label: 'Justify' },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = style.textAlign === opt.val;
              return (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => patch({ textAlign: active ? '' : opt.val })}
                  title={opt.label}
                  className={`w-9 h-8 rounded-lg inline-flex items-center justify-center transition cursor-pointer ${
                    active ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* BOX STYLING & SPACING (Pic 2) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0a2558]">
          <Paintbrush className="w-4 h-4 text-[#1d6ef5]" />
          Box Fill, Accent Bar &amp; Spacing
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">Background Fill</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {BG_FILLS.map((bg) => {
                const active = style.bgFill === bg.value;
                return (
                  <button
                    key={bg.label}
                    type="button"
                    onClick={() => patch({ bgFill: bg.value })}
                    title={bg.label}
                    style={{ backgroundColor: bg.preview }}
                    className={`w-7 h-7 rounded-lg border-2 transition cursor-pointer ${
                      active ? 'border-rose-500 scale-105' : 'border-slate-300 hover:border-slate-400'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">Left Accent Quote Bar</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {ACCENT_BARS.map((bar) => {
                const active = style.accentBarColor === bar.value;
                return (
                  <button
                    key={bar.label}
                    type="button"
                    onClick={() => patch({ accentBarColor: bar.value })}
                    title={bar.label}
                    style={{ backgroundColor: bar.preview }}
                    className={`w-7 h-7 rounded-lg border-2 transition cursor-pointer ${
                      active ? 'border-rose-500 scale-105' : 'border-slate-300 hover:border-slate-400'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Padding & Size Steppers */}
        <div className="grid grid-cols-2 gap-3">
          <StepperField label="Top (px)" value={style.paddingTop} step={4} onChange={(v) => patch({ paddingTop: v })} />
          <StepperField label="Bottom (px)" value={style.paddingBottom} step={4} onChange={(v) => patch({ paddingBottom: v })} />
          <StepperField label="Left (px)" value={style.paddingLeft} step={4} onChange={(v) => patch({ paddingLeft: v })} />
          <StepperField label="Right (px)" value={style.paddingRight} step={4} onChange={(v) => patch({ paddingRight: v })} />
          <StepperField label="Height (px, 0=auto)" value={style.heightPx} step={20} onChange={(v) => patch({ heightPx: v })} />
          <StepperField label="Width (px, 0=auto)" value={style.widthPx} step={20} onChange={(v) => patch({ widthPx: v })} />
        </div>
      </div>
    </div>
  );
}
