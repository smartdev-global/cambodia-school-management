'use client';

import Link from 'next/link';
import { Plus, ExternalLink, Sparkles } from 'lucide-react';
import { ImageUploadField } from '@/components/admin/ImageUploadField';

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
  return (
    <div className="space-y-1">
      {label && <label className="block text-[11px] font-semibold text-slate-600">{label}</label>}
      <div className="flex gap-1.5">
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
        />
        {quickPages.length > 0 && (
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) onChange(e.target.value);
            }}
            aria-label="Quick select page"
            className="w-36 rounded-xl border border-slate-300 bg-slate-50 px-2 py-2 text-[11px] font-semibold text-slate-700 cursor-pointer"
          >
            <option value="">Quick Pick...</option>
            {quickPages.map((p) => (
              <option key={p.url} value={p.url}>
                {p.label}
              </option>
            ))}
          </select>
        )}
      </div>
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
