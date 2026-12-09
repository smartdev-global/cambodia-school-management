'use client';

import { useEffect, useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  SquarePen,
  Plus,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Columns3,
  GripVertical,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const SECTION_TYPES = [
  'hero_banner',
  'welcome_message',
  'about_school',
  'mission_vision',
  'academic_programs',
  'school_facilities',
  'why_choose_us',
  'latest_news',
  'upcoming_events',
  'gallery',
  'testimonials',
  'contact_info',
  'custom_cards',
];

const DEFAULT_LAYOUT = {
  columns: 3,
  headerAlign: 'center',
  cardAlign: 'left',
  justifyCards: 'left',
};

const SECTION_GUIDES = {
  hero_banner: 'Uses Title, Subtitle, CTA Button/URL, and up to 2 Stat Items on the right-hand floating card.',
  welcome_message: 'Uses Subtitle (pill badge), Title, Description, and CTA Button/URL.',
  about_school: 'Uses Title, Description, CTA Button/URL, and up to 3 animated Stat Counter Items (Label + Value).',
  mission_vision: 'Uses Title and Card Items (Vision / Mission cards). Supports 1-4 columns & alignment.',
  academic_programs: 'Uses Title, Subtitle, and Program Card Items (Title, Desc, Link URL). Supports 1-4 columns & alignment.',
  school_facilities: 'Uses Title and Facility Card Items (Title, Desc). Supports 1-4 columns & alignment.',
  why_choose_us: 'Uses Title and Highlight Card Items (Title, Desc). Supports 1-4 columns & alignment.',
  latest_news: 'Automatically pulls latest published articles from Content Management. Use Layout Controls below to adjust columns/alignment.',
  upcoming_events: 'Automatically pulls upcoming published events from News & Events. Use Layout Controls below to adjust columns/alignment.',
  gallery: 'Automatically pulls published albums from Gallery Management. Use Layout Controls below to adjust columns/alignment.',
  testimonials: 'Uses Title and Parent Quote Items (Name, Role, Quote EN/KM) in an animated carousel.',
  contact_info: 'Uses Subtitle, Title, Description, CTA Button/URL, optional Image, custom Highlight Items, and Website Settings contact info.',
  custom_cards: 'Flexible Dynamic Cards section! Add unlimited cards with Image, Badge, Title, Description, and CTA link, with full column & alignment control.',
};

const STARTER_CARDS = {
  custom_cards: [
    {
      badgeEn: 'Scholarship',
      badgeKm: 'អាហារូបករណ៍',
      titleEn: '2026 Merit Scholarships',
      titleKm: 'អាហារូបករណ៍ឆ្នើម ២០២៦',
      descEn: 'Up to 50% tuition support for top-performing primary and high school applicants.',
      descKm: 'ផ្តល់អាហារូបករណ៍រហូតដល់ ៥០% សម្រាប់សិស្សពូកែ។',
      ctaLabelEn: 'Apply Now',
      url: '/admissions',
    },
    {
      badgeEn: 'STEM Lab',
      badgeKm: 'មន្ទីរពិសោធន៍',
      titleEn: 'Robotics & Coding Club',
      titleKm: 'ក្លឹបរ៉ូបូតិច និងសរសេរកូដ',
      descEn: 'Hands-on robotics, AI literacy, and national competition preparation.',
      descKm: 'ការអនុវត្តផ្ទាល់លើរ៉ូបូតិច និងការសរសេរកូដ។',
      ctaLabelEn: 'Explore',
      url: '/events',
    },
  ],
};

const EMPTY_SECTION = {
  sectionType: 'custom_cards',
  title: { km: '', en: '' },
  subtitle: { km: '', en: '' },
  description: { km: '', en: '' },
  imageUrl: '',
  ctaLabel: { km: '', en: '' },
  ctaUrl: '',
  layout: { ...DEFAULT_LAYOUT },
  items: [],
  isVisible: true,
  status: 'published',
};

export default function HomepageBuilderPage() {
  const { toast } = useToast();
  const [sections, setSections] = useState([]);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  const load = async () => {
    const res = await adminFetch('/admin/website/sections?limit=50');
    setSections((res.data || []).sort((a, b) => (a.order || 0) - (b.order || 0)));
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const persistSectionOrder = async (reordered) => {
    setSections(reordered.map((s, i) => ({ ...s, order: i + 1 })));
    try {
      await adminFetch('/admin/website/sections/reorder', {
        method: 'PUT',
        body: JSON.stringify({ items: reordered.map((s, i) => ({ id: s._id, order: i + 1 })) }),
      });
      toast.success('Homepage order updated');
      load();
    } catch (err) {
      toast.error(err.message);
      load();
    }
  };

  const move = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    await persistSectionOrder(copy);
  };

  const handleDropSection = async (targetId) => {
    setDragOverId(null);
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const fromIdx = sections.findIndex((s) => s._id === draggedId);
    const toIdx = sections.findIndex((s) => s._id === targetId);
    setDraggedId(null);
    if (fromIdx === -1 || toIdx === -1) return;
    const copy = [...sections];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    await persistSectionOrder(copy);
  };

  const toggleVisible = async (sec) => {
    try {
      await adminFetch(`/admin/website/sections/${sec._id}`, {
        method: 'PUT',
        body: JSON.stringify({ isVisible: !sec.isVisible }),
      });
      toast.success(sec.isVisible ? 'Section hidden' : 'Section visible');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveForm = async (e) => {
    e.preventDefault();
    try {
      if (editing._id) {
        await adminFetch(`/admin/website/sections/${editing._id}`, {
          method: 'PUT',
          body: JSON.stringify({
            sectionType: editing.sectionType,
            title: editing.title,
            subtitle: editing.subtitle,
            description: editing.description,
            imageUrl: editing.imageUrl || '',
            ctaLabel: editing.ctaLabel,
            ctaUrl: editing.ctaUrl,
            layout: editing.layout || DEFAULT_LAYOUT,
            items: editing.items || [],
            isVisible: editing.isVisible,
            status: editing.status,
          }),
        });
        toast.success('Section updated & published');
      } else {
        await adminFetch('/admin/website/sections', {
          method: 'POST',
          body: JSON.stringify({ ...editing, order: sections.length + 1 }),
        });
        toast.success('Section added to homepage');
      }
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updateItemField = (index, key, val) => {
    const next = [...(editing.items || [])];
    next[index] = { ...next[index], [key]: val };
    setEditing({ ...editing, items: next });
  };

  const addItemRow = () => {
    const next = [
      ...(editing.items || []),
      {
        titleEn: '',
        titleKm: '',
        descEn: '',
        descKm: '',
        badgeEn: '',
        badgeKm: '',
        imageUrl: '',
        ctaLabelEn: '',
        ctaLabelKm: '',
        url: '',
      },
    ];
    setEditing({ ...editing, items: next });
  };

  const moveItemRow = (index, dir) => {
    const target = index + dir;
    const list = [...(editing.items || [])];
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);
    setEditing({ ...editing, items: list });
  };

  const removeItemRow = (index) => {
    const next = (editing.items || []).filter((_, idx) => idx !== index);
    setEditing({ ...editing, items: next });
  };

  return (
    <AdminShell
      title="Homepage Builder"
      subtitle="Add, edit, delete, reorder, show/hide, and publish homepage sections"
      actions={
        <button
          onClick={() => setEditing({ ...EMPTY_SECTION })}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5] text-white text-xs font-bold shadow-sm hover:opacity-95 transition"
        >
          <Plus className="w-4 h-4" /> Add Section
        </button>
      }
    >
      {editing && (
        <form noValidate onSubmit={saveForm} className="bg-white rounded-xl border border-slate-200 p-6 mb-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold uppercase text-[#0a2558]">
              {editing._id ? `Editing: ${editing.sectionType.replace(/_/g, ' ')}` : 'Add New Homepage Section'}
            </h2>
            <button type="button" onClick={() => setEditing(null)} className="text-xs font-semibold text-slate-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Section Type</label>
              <select
                value={editing.sectionType}
                onChange={(e) => setEditing({ ...editing, sectionType: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {SECTION_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl bg-blue-50/80 border border-blue-200/80 px-4 py-2.5 text-xs text-[#0a2558]">
            <span className="font-bold">Section Guide: </span>
            {SECTION_GUIDES[editing.sectionType] || 'Configure this section’s bilingual content and layout below.'}
          </div>

          <BilingualInput label="Section Title" value={editing.title} onChange={(title) => setEditing({ ...editing, title })} />
          <BilingualInput label="Subtitle" value={editing.subtitle} onChange={(subtitle) => setEditing({ ...editing, subtitle })} />
          <BilingualInput label="Description" multiline value={editing.description} onChange={(description) => setEditing({ ...editing, description })} />

          <ImageUploadField
            label="Section Image (Optional)"
            folder="homepage"
            value={editing.imageUrl || ''}
            onChange={(imageUrl) => setEditing({ ...editing, imageUrl })}
          />

          {/* Layout & Alignment Controls */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0a2558]">
                <Columns3 className="w-4 h-4 text-[#1d6ef5]" />
                Layout, Columns &amp; Alignment
              </div>
              <span className="text-[11px] text-slate-500">
                Applies to card grids &amp; Dynamic Cards sections
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">Columns (Desktop)</label>
                <div className="grid grid-cols-4 gap-1 bg-white p-1 rounded-xl border border-slate-200">
                  {[1, 2, 3, 4].map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          layout: { ...DEFAULT_LAYOUT, ...(editing.layout || {}), columns: col },
                        })
                      }
                      className={`py-1.5 rounded-lg text-xs font-bold transition ${
                        (editing.layout?.columns ?? 3) === col
                          ? 'bg-[#0a2558] text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {col}
                    </button>
                  ))}
                </div>
              </div>

              {[
                { key: 'headerAlign', label: 'Header Alignment' },
                { key: 'cardAlign', label: 'Card Text Alignment' },
                { key: 'justifyCards', label: 'Cards Position' },
              ].map((ctrl) => (
                <div key={ctrl.key}>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">{ctrl.label}</label>
                  <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-xl border border-slate-200">
                    {[
                      { val: 'left', label: 'Left', icon: AlignLeft },
                      { val: 'center', label: 'Center', icon: AlignCenter },
                      { val: 'right', label: 'Right', icon: AlignRight },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const active = (editing.layout?.[ctrl.key] || DEFAULT_LAYOUT[ctrl.key]) === opt.val;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              layout: { ...DEFAULT_LAYOUT, ...(editing.layout || {}), [ctrl.key]: opt.val },
                            })
                          }
                          className={`py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition ${
                            active ? 'bg-[#1d6ef5] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                          }`}
                          title={opt.label}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Live Layout Preview Strip */}
            <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
              <div
                className={`text-[11px] font-bold text-[#0a2558] ${
                  (editing.layout?.headerAlign || 'center') === 'center'
                    ? 'text-center'
                    : (editing.layout?.headerAlign || 'center') === 'right'
                    ? 'text-right'
                    : 'text-left'
                }`}
              >
                Preview Header ({editing.layout?.headerAlign || 'center'})
              </div>
              <div
                className={`flex flex-wrap gap-2 ${
                  (editing.layout?.justifyCards || 'left') === 'center'
                    ? 'justify-center'
                    : (editing.layout?.justifyCards || 'left') === 'right'
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                {Array.from({ length: Math.min((editing.items || []).length || 2, editing.layout?.columns ?? 3) }).map(
                  (_, i) => (
                    <div
                      key={i}
                      style={{
                        width: `calc(${100 / (editing.layout?.columns ?? 3)}% - 8px)`,
                        minWidth: '80px',
                      }}
                      className={`rounded-lg border border-blue-100 bg-blue-50/50 px-2.5 py-2 text-[10px] font-semibold text-slate-600 ${
                        (editing.layout?.cardAlign || 'left') === 'center'
                          ? 'text-center'
                          : (editing.layout?.cardAlign || 'left') === 'right'
                          ? 'text-right'
                          : 'text-left'
                      }`}
                    >
                      Card {i + 1}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <BilingualInput label="CTA Button Label" value={editing.ctaLabel} onChange={(ctaLabel) => setEditing({ ...editing, ctaLabel })} />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">CTA URL</label>
              <input
                type="text"
                value={editing.ctaUrl || ''}
                onChange={(e) => setEditing({ ...editing, ctaUrl: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Structured Section Items Editor */}
          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-slate-600">
                Section Cards / Items ({(editing.items || []).length})
              </span>
              <div className="flex items-center gap-2">
                {STARTER_CARDS[editing.sectionType] && (editing.items || []).length === 0 && (
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, items: [...STARTER_CARDS[editing.sectionType]] })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-[#1d6ef5]"
                  >
                    Load Starter Cards
                  </button>
                )}
                <button
                  type="button"
                  onClick={addItemRow}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Card Item
                </button>
              </div>
            </div>
            {(editing.items || []).map((item, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex justify-between items-center text-[11px] font-bold text-slate-500">
                  <span>Item #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => moveItemRow(idx, -1)} className="text-slate-500 hover:text-slate-800" title="Move Up">
                      ↑
                    </button>
                    <button type="button" onClick={() => moveItemRow(idx, 1)} className="text-slate-500 hover:text-slate-800" title="Move Down">
                      ↓
                    </button>
                    <button type="button" onClick={() => removeItemRow(idx)} className="text-rose-600 hover:underline">
                      Remove
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    placeholder="Title (EN) / Name / Value"
                    value={item.titleEn || item.labelEn || item.name || ''}
                    onChange={(e) => updateItemField(idx, item.labelEn !== undefined ? 'labelEn' : item.name !== undefined ? 'name' : 'titleEn', e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  />
                  <input
                    placeholder="Title (KM)"
                    value={item.titleKm || item.labelKm || ''}
                    onChange={(e) => updateItemField(idx, item.labelKm !== undefined ? 'labelKm' : 'titleKm', e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-khmer"
                  />
                  <input
                    placeholder="Description / Quote (EN) / Value"
                    value={item.descEn || item.textEn || item.quoteEn || item.value || ''}
                    onChange={(e) => updateItemField(idx, item.textEn !== undefined ? 'textEn' : item.quoteEn !== undefined ? 'quoteEn' : item.value !== undefined ? 'value' : 'descEn', e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  />
                  <input
                    placeholder="Description / Quote (KM)"
                    value={item.descKm || item.textKm || item.quoteKm || ''}
                    onChange={(e) => updateItemField(idx, item.textKm !== undefined ? 'textKm' : item.quoteKm !== undefined ? 'quoteKm' : 'descKm', e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-khmer"
                  />
                  <input
                    placeholder="Badge (EN, optional)"
                    value={item.badgeEn || ''}
                    onChange={(e) => updateItemField(idx, 'badgeEn', e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  />
                  <input
                    placeholder="Badge (KM, optional)"
                    value={item.badgeKm || ''}
                    onChange={(e) => updateItemField(idx, 'badgeKm', e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-khmer"
                  />
                  <input
                    placeholder="Button Label (EN, optional)"
                    value={item.ctaLabelEn || ''}
                    onChange={(e) => updateItemField(idx, 'ctaLabelEn', e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  />
                  <input
                    placeholder="Link URL (e.g. /news or /forms/...)"
                    value={item.url || ''}
                    onChange={(e) => updateItemField(idx, 'url', e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  />
                </div>
                <ImageUploadField
                  label="Card Image (Optional)"
                  folder="homepage"
                  value={item.imageUrl || ''}
                  onChange={(url) => updateItemField(idx, 'imageUrl', url)}
                />
              </div>
            ))}
          </div>

          <button type="submit" className="px-5 py-2 rounded-lg bg-[#0f2942] text-white text-xs font-semibold">
            {editing._id ? 'Save Changes' : 'Create Section'}
          </button>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {sections.map((sec, idx) => (
          <div
            key={sec._id}
            draggable
            onDragStart={() => setDraggedId(sec._id)}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverId !== sec._id) setDragOverId(sec._id);
            }}
            onDragLeave={() => {
              if (dragOverId === sec._id) setDragOverId(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              handleDropSection(sec._id);
            }}
            onDragEnd={() => {
              setDraggedId(null);
              setDragOverId(null);
            }}
            className={`p-4 flex items-center justify-between gap-4 transition ${
              draggedId === sec._id
                ? 'opacity-45 bg-blue-50/40'
                : dragOverId === sec._id
                  ? 'bg-blue-50/70 ring-2 ring-inset ring-[#1d6ef5]/50'
                  : 'hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-start gap-3">
              <GripVertical className="w-4 h-4 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing mt-1 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">{sec.sectionType}</span>
                  {sec.layout?.columns && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-[#1d6ef5]">
                      {sec.layout.columns} col • {sec.layout.justifyCards || 'left'}
                    </span>
                  )}
                  <StatusBadge status={sec.isVisible ? 'published' : 'draft'} />
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-1">{sec.title?.en || sec.sectionType}</div>
                <div className="text-xs text-slate-500 font-khmer">{sec.title?.km}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={() => move(idx, -1)} className="p-1.5 rounded hover:bg-slate-100" title="Move Up"><ArrowUp className="w-4 h-4" /></button>
              <button onClick={() => move(idx, 1)} className="p-1.5 rounded hover:bg-slate-100" title="Move Down"><ArrowDown className="w-4 h-4" /></button>
              <button onClick={() => toggleVisible(sec)} className="p-1.5 rounded hover:bg-slate-100" title="Show/Hide">
                {sec.isVisible ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
              </button>
              <button
                onClick={() =>
                  setEditing({
                    ...sec,
                    layout: { ...DEFAULT_LAYOUT, ...(sec.layout || {}) },
                  })
                }
                className="p-1.5 rounded hover:bg-slate-100"
                title="Edit"
              >
                <SquarePen className="w-4 h-4 text-slate-500" />
              </button>
              <button onClick={() => setDeleteTarget(sec)} className="p-1.5 rounded hover:bg-rose-50" title="Delete">
                <Trash2 className="w-4 h-4 text-rose-600" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Homepage Section"
        message={`Delete section "${deleteTarget?.sectionType}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/website/sections/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('Section deleted');
          setDeleteTarget(null);
          load();
        }}
      />
    </AdminShell>
  );
}
