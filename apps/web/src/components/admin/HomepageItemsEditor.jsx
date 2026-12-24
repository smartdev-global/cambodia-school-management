'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Plus,
  ExternalLink,
  Sparkles,
  Search,
  ChevronDown,
  Check,
  Compass,
  Target,
  Eye,
  GraduationCap,
  Award,
  ShieldCheck,
  Building2,
  Code2,
  Bot,
  Cpu,
  BrainCircuit,
  CheckCircle2,
  Users,
  Trophy,
  Lightbulb,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  EyeOff,
} from 'lucide-react';
import { ImageUploadField } from '@/components/admin/ImageUploadField';

export const CARD_ICON_OPTIONS = [
  { key: 'compass', label: 'Compass', icon: Compass },
  { key: 'target', label: 'Target', icon: Target },
  { key: 'eye', label: 'Vision Eye', icon: Eye },
  { key: 'lightbulb', label: 'Idea', icon: Lightbulb },
  { key: 'sparkles', label: 'Sparkles', icon: Sparkles },
  { key: 'graduation', label: 'Graduation', icon: GraduationCap },
  { key: 'award', label: 'Award', icon: Award },
  { key: 'trophy', label: 'Trophy', icon: Trophy },
  { key: 'shield', label: 'Shield', icon: ShieldCheck },
  { key: 'building', label: 'Campus', icon: Building2 },
  { key: 'code', label: 'Coding', icon: Code2 },
  { key: 'bot', label: 'Robotics', icon: Bot },
  { key: 'cpu', label: 'IoT / Hardware', icon: Cpu },
  { key: 'brain', label: 'AI / Brain', icon: BrainCircuit },
  { key: 'check', label: 'Check', icon: CheckCircle2 },
  { key: 'users', label: 'Community', icon: Users },
];

export const ICON_COLOR_PRESETS = [
  { key: '', label: 'Default', preview: 'bg-slate-200 text-slate-600' },
  { key: 'navy', label: 'Navy', preview: 'bg-[#0a2558] text-[#facc15]' },
  { key: 'gold', label: 'Gold', preview: 'bg-[#facc15] text-[#0a2558]' },
  { key: 'blue', label: 'Blue', preview: 'bg-[#1d6ef5] text-white' },
  { key: 'emerald', label: 'Emerald', preview: 'bg-emerald-600 text-white' },
  { key: 'rose', label: 'Rose', preview: 'bg-rose-600 text-white' },
  { key: 'purple', label: 'Purple', preview: 'bg-violet-600 text-white' },
];

const TEXT_COLOR_SWATCHES = ['#0a2558', '#1e293b', '#475569', '#1d6ef5', '#059669', '#d97706', '#e11d48', '#7c3aed'];

const ALIGN_OPTIONS = [
  { key: 'left', label: 'Left', icon: AlignLeft },
  { key: 'center', label: 'Center', icon: AlignCenter },
  { key: 'right', label: 'Right', icon: AlignRight },
  { key: 'justify', label: 'Justify', icon: AlignJustify },
];

const ICON_CARD_SECTIONS = new Set([
  'mission_vision',
  'academic_programs',
  'school_facilities',
  'why_choose_us',
  'custom_cards',
]);

function CardAppearanceControls({ item, idx, onUpdate }) {
  return (
    <div className="pt-3 mt-1 border-t border-slate-200/80 space-y-3">
      <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
        Card Icon, Color &amp; Alignment
      </div>

      {/* Icon Picker */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-semibold text-slate-600">Icon</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdate(idx, 'icon', item.icon === 'none' ? '' : 'none')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                item.icon === 'none'
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <EyeOff className="w-3 h-3" />
              {item.icon === 'none' ? 'Icon Hidden' : 'Hide Icon'}
            </button>
            {item.icon && item.icon !== 'none' && (
              <button
                type="button"
                onClick={() => onUpdate(idx, 'icon', '')}
                className="text-[10px] font-bold text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                Reset Default
              </button>
            )}
          </div>
        </div>
        {item.icon !== 'none' && (
          <div className="flex flex-wrap gap-1.5">
            {CARD_ICON_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = item.icon === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  title={opt.label}
                  onClick={() => onUpdate(idx, 'icon', active ? '' : opt.key)}
                  className={`w-8 h-8 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                    active
                      ? 'bg-[#0a2558] text-[#facc15] border-[#0a2558] shadow-xs scale-105'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-[#1d6ef5] hover:text-[#1d6ef5]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Icon Color + Text Alignment */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <span className="block text-[11px] font-semibold text-slate-600 mb-1.5">Icon Badge Color</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {ICON_COLOR_PRESETS.map((p) => {
              const active = (item.iconTheme || '') === p.key;
              return (
                <button
                  key={p.key || 'default'}
                  type="button"
                  title={p.label}
                  onClick={() => onUpdate(idx, 'iconTheme', p.key)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${p.preview} ${
                    active ? 'ring-2 ring-[#1d6ef5] ring-offset-1 border-transparent' : 'border-slate-200/70 opacity-85 hover:opacity-100'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-[11px] font-semibold text-slate-600 mb-1.5">Text Alignment</span>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 gap-0.5">
            {ALIGN_OPTIONS.map((al) => {
              const Icon = al.icon;
              const active = (item.textAlign || '') === al.key;
              return (
                <button
                  key={al.key}
                  type="button"
                  title={al.label}
                  onClick={() => onUpdate(idx, 'textAlign', active ? '' : al.key)}
                  className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                    active ? 'bg-[#0a2558] text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Title & Body Text Colors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-600">Title Color</span>
            {item.titleColor && (
              <button type="button" onClick={() => onUpdate(idx, 'titleColor', '')} className="text-[10px] text-slate-400 hover:text-rose-600 cursor-pointer">
                Reset
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {TEXT_COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                title={hex}
                onClick={() => onUpdate(idx, 'titleColor', item.titleColor === hex ? '' : hex)}
                style={{ backgroundColor: hex }}
                className={`w-5 h-5 rounded-full border border-black/10 transition cursor-pointer ${
                  item.titleColor === hex ? 'ring-2 ring-[#1d6ef5] ring-offset-1 scale-110' : 'hover:scale-105'
                }`}
              />
            ))}
            <input
              type="color"
              value={item.titleColor || '#0a2558'}
              onChange={(e) => onUpdate(idx, 'titleColor', e.target.value)}
              title="Custom title color"
              className="w-6 h-6 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-600">Text Color</span>
            {item.textColor && (
              <button type="button" onClick={() => onUpdate(idx, 'textColor', '')} className="text-[10px] text-slate-400 hover:text-rose-600 cursor-pointer">
                Reset
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {TEXT_COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                title={hex}
                onClick={() => onUpdate(idx, 'textColor', item.textColor === hex ? '' : hex)}
                style={{ backgroundColor: hex }}
                className={`w-5 h-5 rounded-full border border-black/10 transition cursor-pointer ${
                  item.textColor === hex ? 'ring-2 ring-[#1d6ef5] ring-offset-1 scale-110' : 'hover:scale-105'
                }`}
              />
            ))}
            <input
              type="color"
              value={item.textColor || '#475569'}
              onChange={(e) => onUpdate(idx, 'textColor', e.target.value)}
              title="Custom text color"
              className="w-6 h-6 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export const AUTO_SYNCED_DYNAMIC_SECTIONS = {
  latest_news: {
    label: 'News & Articles',
    href: '/admin/website/contents',
    description: 'This section automatically displays your latest published articles from Content Management.',
  },
  upcoming_events: {
    label: 'School Events',
    href: '/admin/website/events',
    description: 'This section automatically displays your upcoming published events from Events Management.',
  },
  gallery: {
    label: 'Photo Galleries',
    href: '/admin/website/galleries',
    description: 'This section automatically displays published photo albums from Gallery Management.',
  },
};

export function createEmptyItemForType(sectionType) {
  switch (sectionType) {
    case 'about_school':
    case 'hero_banner':
      return { value: '', labelEn: '', labelKm: '' };
    case 'mission_vision':
      return { titleEn: '', titleKm: '', textEn: '', textKm: '' };
    case 'academic_programs':
      return { titleEn: '', titleKm: '', descEn: '', descKm: '', url: '/programs' };
    case 'school_facilities':
    case 'why_choose_us':
    case 'contact_info':
      return { titleEn: '', titleKm: '', descEn: '', descKm: '' };
    case 'testimonials':
      return { name: '', roleEn: 'Parent', roleKm: 'មាតាបិតាសិស្ស', quoteEn: '', quoteKm: '', imageUrl: '' };
    case 'partners':
      return { titleEn: '', titleKm: '', imageUrl: '', url: '' };
    default:
      return {
        badgeEn: '',
        badgeKm: '',
        titleEn: '',
        titleKm: '',
        descEn: '',
        descKm: '',
        ctaLabelEn: 'Learn More',
        ctaLabelKm: 'ស្វែងយល់បន្ថែម',
        url: '',
        imageUrl: '',
      };
  }
}

export function QuickPageUrlInput({ label = 'Link URL', value = '', onChange, quickPages = [], placeholder = '/admissions' }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchRef.current?.focus(), 0);
    } else {
      setQuery('');
    }
  }, [open]);

  const filteredPages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return quickPages;
    return quickPages.filter(
      (p) =>
        String(p.label || '').toLowerCase().includes(q) ||
        String(p.url || '').toLowerCase().includes(q)
    );
  }, [quickPages, query]);

  return (
    <div ref={wrapRef} className="space-y-1 relative">
      {label && <label className="block text-[11px] font-semibold text-slate-600">{label}</label>}
      <div className="flex gap-1.5">
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
        />
        {quickPages.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Quick select page"
            aria-expanded={open}
            className={`w-36 shrink-0 rounded-xl border px-3 py-2 text-[11px] font-semibold flex items-center justify-between gap-1.5 transition cursor-pointer ${
              open
                ? 'border-[#0a2558] bg-blue-50/60 text-[#0a2558] ring-2 ring-[#0a2558]/15'
                : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            <span className="truncate">Quick Pick...</span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>

      {open && quickPages.length > 0 && (
        <div className="absolute right-0 left-0 sm:left-auto sm:w-80 bottom-full mb-1.5 z-50 rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 bg-slate-50/90">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search page title or URL..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2.5 py-1.5 text-xs focus:outline-none focus:border-[#0a2558]"
              />
            </div>
          </div>
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-50">
            {filteredPages.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-slate-400">No matching page found</div>
            ) : (
              filteredPages.map((p) => {
                const isSelected = value === p.url;
                return (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => {
                      onChange(p.url);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                      isSelected ? 'bg-blue-50 text-[#0a2558]' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{p.label.replace(/\s*\([^)]*\)\s*$/, '')}</div>
                      <div className="text-[10.5px] font-mono text-slate-400 truncate">{p.url}</div>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#0a2558] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function HomepageItemsEditor({
  sectionType,
  items = [],
  starterCards,
  quickPages = [],
  onLoadStarter,
  onAdd,
  onUpdate,
  onMove,
  onRemove,
}) {
  const autoDynamic = AUTO_SYNCED_DYNAMIC_SECTIONS[sectionType];
  if (autoDynamic) {
    return (
      <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-6 text-center space-y-3">
        <div className="w-10 h-10 rounded-xl bg-white text-[#1d6ef5] border border-blue-200 flex items-center justify-center mx-auto shadow-xs">
          <Sparkles className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-extrabold text-[#0a2558]">Auto-Populated Section</h3>
        <p className="text-xs text-slate-600 max-w-md mx-auto">{autoDynamic.description}</p>
        <Link
          href={autoDynamic.href}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold shadow-xs transition"
        >
          Manage {autoDynamic.label} <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  const addButtonLabel =
    sectionType === 'about_school' || sectionType === 'hero_banner'
      ? 'Add Stat Counter'
      : sectionType === 'testimonials'
        ? 'Add Testimonial'
        : sectionType === 'partners'
          ? 'Add Partner Logo'
          : sectionType === 'mission_vision'
            ? 'Add Vision / Mission Card'
            : 'Add Card Item';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase text-slate-600">
          Section Items ({items.length})
        </span>
        <div className="flex items-center gap-2">
          {starterCards && items.length === 0 && (
            <button
              type="button"
              onClick={onLoadStarter}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-xs font-bold text-[#1d6ef5] cursor-pointer"
            >
              Load Starter Cards
            </button>
          )}
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-xs font-bold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {addButtonLabel}
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
          No items yet. Click <strong>{addButtonLabel}</strong> above to add one.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
              <div className="flex justify-between items-center text-xs font-bold text-slate-600">
                <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[#0a2558]">
                  Item #{idx + 1}
                </span>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => onMove(idx, -1)} className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer" title="Move Up">
                    ↑
                  </button>
                  <button type="button" onClick={() => onMove(idx, 1)} className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer" title="Move Down">
                    ↓
                  </button>
                  <button type="button" onClick={() => onRemove(idx)} className="px-2.5 py-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer">
                    Remove
                  </button>
                </div>
              </div>

              {(sectionType === 'about_school' || sectionType === 'hero_banner') && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Stat Value (e.g. 6–18 Yrs)</label>
                    <input
                      value={item.value || ''}
                      onChange={(e) => onUpdate(idx, 'value', e.target.value)}
                      placeholder="100%"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Label (English)</label>
                    <input
                      value={item.labelEn || item.titleEn || ''}
                      onChange={(e) => onUpdate(idx, 'labelEn', e.target.value)}
                      placeholder="Hands-On Lab Learning"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Label (ភាសាខ្មែរ)</label>
                    <input
                      value={item.labelKm || item.titleKm || ''}
                      onChange={(e) => onUpdate(idx, 'labelKm', e.target.value)}
                      placeholder="ការអនុវត្តផ្ទាល់"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                    />
                  </div>
                </div>
              )}

              {sectionType === 'mission_vision' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Card Title (EN)</label>
                    <input
                      value={item.titleEn || ''}
                      onChange={(e) => onUpdate(idx, 'titleEn', e.target.value)}
                      placeholder="Our Vision"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Card Title (KM)</label>
                    <input
                      value={item.titleKm || ''}
                      onChange={(e) => onUpdate(idx, 'titleKm', e.target.value)}
                      placeholder="ចក្ខុវិស័យ"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Content (EN)</label>
                    <textarea
                      rows={3}
                      value={item.textEn ?? item.descEn ?? ''}
                      onChange={(e) => onUpdate(idx, 'textEn', e.target.value)}
                      placeholder="Describe vision or mission..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Content (KM)</label>
                    <textarea
                      rows={3}
                      value={item.textKm ?? item.descKm ?? ''}
                      onChange={(e) => onUpdate(idx, 'textKm', e.target.value)}
                      placeholder="ពិពណ៌នា..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                    />
                  </div>
                </div>
              )}

              {sectionType === 'testimonials' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Person Name</label>
                      <input
                        value={item.name || item.titleEn || ''}
                        onChange={(e) => onUpdate(idx, 'name', e.target.value)}
                        placeholder="Sokha Chan"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Role (EN)</label>
                      <input
                        value={item.roleEn || ''}
                        onChange={(e) => onUpdate(idx, 'roleEn', e.target.value)}
                        placeholder="Parent of Grade 7 Student"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Role (KM)</label>
                      <input
                        value={item.roleKm || ''}
                        onChange={(e) => onUpdate(idx, 'roleKm', e.target.value)}
                        placeholder="មាតាបិតាសិស្ស"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Quote (EN)</label>
                      <textarea
                        rows={3}
                        value={item.quoteEn || item.descEn || ''}
                        onChange={(e) => onUpdate(idx, 'quoteEn', e.target.value)}
                        placeholder="Parent or student quote..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Quote (KM)</label>
                      <textarea
                        rows={3}
                        value={item.quoteKm || item.descKm || ''}
                        onChange={(e) => onUpdate(idx, 'quoteKm', e.target.value)}
                        placeholder="មតិយោបល់..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                      />
                    </div>
                  </div>
                  <ImageUploadField
                    label="Person Photo (Optional)"
                    folder="homepage"
                    value={item.imageUrl || ''}
                    onChange={(url) => onUpdate(idx, 'imageUrl', url)}
                  />
                </div>
              )}

              {sectionType === 'partners' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Partner Name (EN)</label>
                      <input
                        value={item.titleEn || ''}
                        onChange={(e) => onUpdate(idx, 'titleEn', e.target.value)}
                        placeholder="Partner / Organization Name"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Partner Name (KM)</label>
                      <input
                        value={item.titleKm || ''}
                        onChange={(e) => onUpdate(idx, 'titleKm', e.target.value)}
                        placeholder="ឈ្មោះដៃគូ"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                      />
                    </div>
                  </div>
                  <QuickPageUrlInput
                    label="Partner Website URL (Optional)"
                    value={item.url || ''}
                    onChange={(val) => onUpdate(idx, 'url', val)}
                    quickPages={quickPages}
                    placeholder="https://..."
                  />
                  <ImageUploadField
                    label="Partner Logo Image"
                    folder="homepage"
                    value={item.imageUrl || ''}
                    onChange={(url) => onUpdate(idx, 'imageUrl', url)}
                  />
                </div>
              )}

              {(sectionType === 'academic_programs' ||
                sectionType === 'school_facilities' ||
                sectionType === 'why_choose_us' ||
                sectionType === 'contact_info') && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Title (EN)</label>
                      <input
                        value={item.titleEn || ''}
                        onChange={(e) => onUpdate(idx, 'titleEn', e.target.value)}
                        placeholder="Card title"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Title (KM)</label>
                      <input
                        value={item.titleKm || ''}
                        onChange={(e) => onUpdate(idx, 'titleKm', e.target.value)}
                        placeholder="ចំណងជើង"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Description (EN)</label>
                      <textarea
                        rows={2}
                        value={item.descEn || ''}
                        onChange={(e) => onUpdate(idx, 'descEn', e.target.value)}
                        placeholder="Short description..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Description (KM)</label>
                      <textarea
                        rows={2}
                        value={item.descKm || ''}
                        onChange={(e) => onUpdate(idx, 'descKm', e.target.value)}
                        placeholder="ពិពណ៌នាសង្ខេប..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                      />
                    </div>
                  </div>
                  {sectionType === 'academic_programs' && (
                    <QuickPageUrlInput
                      label="Program Page Link"
                      value={item.url || ''}
                      onChange={(val) => onUpdate(idx, 'url', val)}
                      quickPages={quickPages}
                      placeholder="/programs"
                    />
                  )}
                </div>
              )}

              {(sectionType === 'custom_cards' || sectionType === 'welcome_message') && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Badge (EN, optional)</label>
                      <input
                        value={item.badgeEn || ''}
                        onChange={(e) => onUpdate(idx, 'badgeEn', e.target.value)}
                        placeholder="e.g. Scholarship"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Badge (KM, optional)</label>
                      <input
                        value={item.badgeKm || ''}
                        onChange={(e) => onUpdate(idx, 'badgeKm', e.target.value)}
                        placeholder="ស្លាក"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Title (EN)</label>
                      <input
                        value={item.titleEn || ''}
                        onChange={(e) => onUpdate(idx, 'titleEn', e.target.value)}
                        placeholder="Card title"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Title (KM)</label>
                      <input
                        value={item.titleKm || ''}
                        onChange={(e) => onUpdate(idx, 'titleKm', e.target.value)}
                        placeholder="ចំណងជើង"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Description (EN)</label>
                      <textarea
                        rows={2}
                        value={item.descEn || ''}
                        onChange={(e) => onUpdate(idx, 'descEn', e.target.value)}
                        placeholder="Card description..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Description (KM)</label>
                      <textarea
                        rows={2}
                        value={item.descKm || ''}
                        onChange={(e) => onUpdate(idx, 'descKm', e.target.value)}
                        placeholder="ពិពណ៌នា..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Button Label (EN)</label>
                      <input
                        value={item.ctaLabelEn || ''}
                        onChange={(e) => onUpdate(idx, 'ctaLabelEn', e.target.value)}
                        placeholder="Apply Now"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <QuickPageUrlInput
                      label="Card Link URL"
                      value={item.url || ''}
                      onChange={(val) => onUpdate(idx, 'url', val)}
                      quickPages={quickPages}
                      placeholder="/admissions"
                    />
                  </div>
                  <ImageUploadField
                    label="Card Image (Optional)"
                    folder="homepage"
                    value={item.imageUrl || ''}
                    onChange={(url) => onUpdate(idx, 'imageUrl', url)}
                  />
                </div>
              )}

              {ICON_CARD_SECTIONS.has(sectionType) && (
                <CardAppearanceControls item={item} idx={idx} onUpdate={onUpdate} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
