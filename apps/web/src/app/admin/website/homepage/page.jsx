'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
  Save,
  Search,
  ExternalLink,
  Layers,
  LayoutGrid,
  Sparkles,
  FileText,
  Compass,
  GraduationCap,
  Building2,
  CheckCircle2,
  Newspaper,
  CalendarDays,
  Images,
  Quote,
  Phone,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal, EmptyState, LoadingSkeleton } from '@/components/admin/AdminUi';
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
  'partners',
  'contact_info',
  'custom_cards',
];

const SECTION_ICONS = {
  hero_banner: Sparkles,
  welcome_message: FileText,
  about_school: Building2,
  mission_vision: Compass,
  academic_programs: GraduationCap,
  school_facilities: Building2,
  why_choose_us: CheckCircle2,
  latest_news: Newspaper,
  upcoming_events: CalendarDays,
  gallery: Images,
  testimonials: Quote,
  partners: Building2,
  contact_info: Phone,
  custom_cards: LayoutGrid,
};

const DEFAULT_LAYOUT = {
  columns: 3,
  headerAlign: 'center',
  cardAlign: 'left',
  justifyCards: 'left',
};

const SECTION_GUIDES = {
  hero_banner: 'Uses Title, Subtitle, CTA Button/URL, and up to 2 Stat Items on the right-hand floating card (when no hero banner photo is active).',
  welcome_message: 'Uses Subtitle (pill badge), Title, Description, and CTA Button/URL.',
  about_school: 'Uses Title, Description, CTA Button/URL, and up to 3 animated Stat Counter Items (Label + Value).',
  mission_vision: 'Uses Title and Card Items (Vision / Mission cards). Supports 1–4 columns & alignment.',
  academic_programs: 'Uses Title, Subtitle, and Program Card Items (Title, Desc, Link URL). Supports 1–4 columns & alignment.',
  school_facilities: 'Uses Title and Facility Card Items (Title, Desc). Supports 1–4 columns & alignment.',
  why_choose_us: 'Uses Title and Highlight Card Items (Title, Desc). Supports 1–4 columns & alignment.',
  latest_news: 'Automatically pulls latest published articles from Content Management.',
  upcoming_events: 'Automatically pulls upcoming published events from News & Events.',
  gallery: 'Automatically pulls published albums from Gallery Management.',
  testimonials: 'Uses Title and Parent Quote Items (Name, Role, Quote EN/KM) in an animated carousel.',
  partners: 'Accreditations & Partner Logos Carousel! Upload Logo image (Card Image), Name (EN/KM), and optional Link URL.',
  contact_info: 'Uses Subtitle, Title, Description, CTA Button/URL, optional Image, custom Highlight Items, and Website Settings contact info.',
  custom_cards: 'Flexible Dynamic Cards section! Add unlimited cards with Image, Badge, Title, Description, and CTA link, with full column & alignment control.',
};

const STARTER_CARDS = {
  partners: [
    { titleEn: 'MoEYS Cambodia', titleKm: 'ក្រសួងអប់រំ យុវជន និងកីឡា', imageUrl: '', url: '' },
    { titleEn: 'Cambridge International', titleKm: 'Cambridge International', imageUrl: '', url: '' },
    { titleEn: 'STEAM Education', titleKm: 'ការអប់រំ STEAM', imageUrl: '', url: '' },
    { titleEn: 'ENJOY AI Robotics', titleKm: 'ENJOY AI Robotics', imageUrl: '', url: '' },
    { titleEn: 'STEM Cambodia', titleKm: 'STEM Cambodia', imageUrl: '', url: '' },
  ],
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
      descKm: 'ការអនុវត្តផ្ទាល់ផ្នែករ៉ូបូតិច និងការត្រៀមប្រកួតថ្នាក់ជាតិ។',
      ctaLabelEn: 'Learn More',
      url: '/programs',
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
  const [editorTab, setEditorTab] = useState('content'); // 'content' | 'layout' | 'items'
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [loadingList, setLoadingList] = useState(true);

  const load = async (autoSelectFirst = false) => {
    setLoadingList(true);
    try {
      const res = await adminFetch('/admin/website/sections?limit=50');
      const sorted = (res.data || []).sort((a, b) => (a.order || 0) - (b.order || 0));
      setSections(sorted);
      if (autoSelectFirst && sorted.length > 0) {
        setEditing({ ...sorted[0], layout: { ...DEFAULT_LAYOUT, ...(sorted[0].layout || {}) } });
      }
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    load(true).catch(() => {});
  }, []);

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((s) =>
      [s.sectionType, s.title?.en, s.title?.km, s.subtitle?.en]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [sections, search]);

  const visibleCount = sections.filter((s) => s.isVisible).length;
  const hiddenCount = sections.length - visibleCount;

  const selectForEdit = (sec) => {
    setEditing({
      ...sec,
      layout: { ...DEFAULT_LAYOUT, ...(sec.layout || {}) },
    });
    setEditorTab('content');
  };

  const openNewSection = () => {
    setEditing({ ...EMPTY_SECTION });
    setEditorTab('content');
  };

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
      if (editing?._id === sec._id) {
        setEditing((prev) => (prev ? { ...prev, isVisible: !sec.isVisible } : prev));
      }
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveForm = async (e) => {
    if (e) e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing._id) {
        const res = await adminFetch(`/admin/website/sections/${editing._id}`, {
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
        if (res.data) selectForEdit(res.data);
      } else {
        const res = await adminFetch('/admin/website/sections', {
          method: 'POST',
          body: JSON.stringify({ ...editing, order: sections.length + 1 }),
        });
        toast.success('Section added to homepage');
        if (res.data) selectForEdit(res.data);
      }
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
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
      subtitle="Visually organize, customize, and reorder homepage sections with live layout controls"
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm transition"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#1d6ef5]" /> View Live Site
          </Link>
          <button
            type="button"
            onClick={openNewSection}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5] text-white text-xs font-bold shadow-sm hover:opacity-95 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Section
          </button>
        </div>
      }
    >
      {/* KPI SUMMARY STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0a2558] to-[#1d6ef5] text-white flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Sections</div>
            <div className="text-xl font-extrabold text-slate-900">{sections.length}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Visible on Homepage</div>
            <div className="text-xl font-extrabold text-slate-900">{visibleCount}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <EyeOff className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Hidden Sections</div>
            <div className="text-xl font-extrabold text-slate-900">{hiddenCount}</div>
          </div>
        </div>
      </div>

      {/* TWO-COLUMN STUDIO LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: SECTIONS OUTLINE */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Sections Outline</h2>
              <p className="text-[11px] text-slate-400">Drag to reorder or click to edit</p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold">
              {filteredSections.length}
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter sections by title or type..."
              className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
            />
          </div>

          {loadingList ? (
            <LoadingSkeleton rows={5} />
          ) : filteredSections.length === 0 ? (
            <EmptyState title="No sections found" subtitle="Click Add Section to create a new homepage block." />
          ) : (
            <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
              {filteredSections.map((sec, idx) => {
                const Icon = SECTION_ICONS[sec.sectionType] || Layers;
                const isSelected = editing?._id === sec._id;
                const isDragging = draggedId === sec._id;
                const isDragOver = dragOverId === sec._id && draggedId !== sec._id;
                return (
                  <div
                    key={sec._id}
                    draggable={!search}
                    onDragStart={() => setDraggedId(sec._id)}
                    onDragOver={(e) => {
                      if (search) return;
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
                    onClick={() => selectForEdit(sec)}
                    className={`p-3 rounded-xl border transition cursor-pointer select-none ${
                      isDragging
                        ? 'opacity-45 border-[#1d6ef5] bg-blue-50/40'
                        : isDragOver
                          ? 'border-dashed border-2 border-[#1d6ef5] bg-blue-50/80'
                          : isSelected
                            ? 'border-[#1d6ef5] bg-blue-50/60 ring-1 ring-[#1d6ef5]/25 shadow-sm'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {!search && (
                          <GripVertical className="w-4 h-4 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing mt-1 shrink-0" />
                        )}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-[#0a2558] text-[#facc15]' : 'bg-slate-100 text-[#0a2558]'
                        }`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold text-slate-400">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {sec.sectionType}
                            </span>
                            <StatusBadge status={sec.isVisible ? 'published' : 'draft'} />
                          </div>
                          <div className="text-xs font-bold text-slate-900 truncate mt-1">
                            {sec.title?.en || sec.sectionType.replace(/_/g, ' ')}
                          </div>
                          {sec.title?.km && (
                            <div className="text-[11px] text-slate-400 font-khmer truncate">{sec.title.km}</div>
                          )}
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {!search && (
                          <>
                            <button
                              type="button"
                              onClick={() => move(idx, -1)}
                              className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => move(idx, 1)}
                              className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleVisible(sec)}
                          className="p-1 rounded hover:bg-slate-100 cursor-pointer"
                          title={sec.isVisible ? 'Hide section' : 'Show section'}
                        >
                          {sec.isVisible ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(sec)}
                          className="p-1 rounded hover:bg-rose-50 text-rose-500 cursor-pointer"
                          title="Delete section"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: SECTION STUDIO EDITOR */}
        <div className="lg:col-span-7">
          {!editing ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1d6ef5] flex items-center justify-center mx-auto">
                <SquarePen className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Select a Section to Edit</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Click any homepage section on the left to customize its bilingual content, columns, alignment, or cards.
              </p>
              <button
                type="button"
                onClick={openNewSection}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0a2558] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add New Section
              </button>
            </div>
          ) : (
            <form noValidate onSubmit={saveForm} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-sm">
              {/* EDITOR HEADER */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#1d6ef5]">
                    {editing._id ? 'Section Settings' : 'New Section'}
                  </span>
                  <h2 className="text-base font-extrabold text-slate-900 capitalize">
                    {editing._id ? editing.sectionType.replace(/_/g, ' ') : 'Create Homepage Section'}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5] hover:opacity-95 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Saving...' : editing._id ? 'Save Changes' : 'Create Section'}
                  </button>
                </div>
              </div>

              {/* 3-TAB NAVIGATION */}
              <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                {[
                  { id: 'content', label: '1. Content & Media' },
                  { id: 'layout', label: '2. Layout & Columns' },
                  { id: 'items', label: `3. Cards / Items (${(editing.items || []).length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEditorTab(tab.id)}
                    className={`flex-1 min-w-[120px] py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer ${
                      editorTab === tab.id
                        ? 'bg-white text-[#0a2558] shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: CONTENT & MEDIA */}
              {editorTab === 'content' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Section Type</label>
                      <select
                        value={editing.sectionType}
                        onChange={(e) => setEditing({ ...editing, sectionType: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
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
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Visibility</label>
                      <select
                        value={editing.isVisible ? 'visible' : 'hidden'}
                        onChange={(e) => setEditing({ ...editing, isVisible: e.target.value === 'visible' })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="visible">Visible on Site</option>
                        <option value="hidden">Hidden</option>
                      </select>
                    </div>
                  </div>

                  <div className="rounded-xl bg-blue-50/80 border border-blue-200/80 px-4 py-2.5 text-xs text-[#0a2558]">
                    <span className="font-bold">Section Guide: </span>
                    {SECTION_GUIDES[editing.sectionType] || 'Configure this section’s bilingual content and layout.'}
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

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <BilingualInput label="CTA Button Label" value={editing.ctaLabel} onChange={(ctaLabel) => setEditing({ ...editing, ctaLabel })} />
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">CTA URL</label>
                      <input
                        type="text"
                        placeholder="/admissions"
                        value={editing.ctaUrl || ''}
                        onChange={(e) => setEditing({ ...editing, ctaUrl: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: LAYOUT & COLUMNS */}
              {editorTab === 'layout' && (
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                            className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                              (editing.layout?.columns ?? 3) === col
                                ? 'bg-[#0a2558] text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {col} Col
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
                                className={`py-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                                  active ? 'bg-[#1d6ef5] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                                }`}
                                title={opt.label}
                              >
                                <Icon className="w-3.5 h-3.5" /> {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Live Layout Preview Strip */}
                  <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
                    <div
                      className={`text-xs font-bold text-[#0a2558] ${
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
                      {Array.from({
                        length: (editing.items || []).length > 0
                          ? Math.min(editing.items.length, 8)
                          : (editing.layout?.columns ?? 3),
                      }).map((_, i) => {
                        const cols = editing.layout?.columns ?? 3;
                        return (
                          <div
                            key={i}
                            style={{
                              width: `calc(${100 / cols}% - ${((cols - 1) * 8) / cols}px)`,
                              minWidth: '72px',
                            }}
                            className={`rounded-lg border border-blue-100 bg-blue-50/50 px-3 py-3 text-[11px] font-semibold text-slate-600 ${
                              (editing.layout?.cardAlign || 'left') === 'center'
                                ? 'text-center'
                                : (editing.layout?.cardAlign || 'left') === 'right'
                                  ? 'text-right'
                                  : 'text-left'
                            }`}
                          >
                            Card {i + 1}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: CARDS / ITEMS */}
              {editorTab === 'items' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase text-slate-600">
                      Section Cards / Items ({(editing.items || []).length})
                    </span>
                    <div className="flex items-center gap-2">
                      {STARTER_CARDS[editing.sectionType] && (editing.items || []).length === 0 && (
                        <button
                          type="button"
                          onClick={() => setEditing({ ...editing, items: [...STARTER_CARDS[editing.sectionType]] })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-xs font-bold text-[#1d6ef5] cursor-pointer"
                        >
                          Load Starter Cards
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={addItemRow}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-xs font-bold text-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Card Item
                      </button>
                    </div>
                  </div>

                  {(editing.items || []).length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                      No custom card items in this section yet. Click <strong>Add Card Item</strong> above.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {(editing.items || []).map((item, idx) => (
                        <div key={idx} className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
                          <div className="flex justify-between items-center text-xs font-bold text-slate-600">
                            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[#0a2558]">
                              Item #{idx + 1}
                            </span>
                            <div className="flex items-center gap-2">
                              <button type="button" onClick={() => moveItemRow(idx, -1)} className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer" title="Move Up">
                                ↑
                              </button>
                              <button type="button" onClick={() => moveItemRow(idx, 1)} className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer" title="Move Down">
                                ↓
                              </button>
                              <button type="button" onClick={() => removeItemRow(idx)} className="px-2.5 py-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer">
                                Remove
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              placeholder="Title (EN) / Name / Value"
                              value={item.titleEn || item.labelEn || item.name || ''}
                              onChange={(e) => updateItemField(idx, item.labelEn !== undefined ? 'labelEn' : item.name !== undefined ? 'name' : 'titleEn', e.target.value)}
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                            />
                            <input
                              placeholder="Title (KM)"
                              value={item.titleKm || item.labelKm || ''}
                              onChange={(e) => updateItemField(idx, item.labelKm !== undefined ? 'labelKm' : 'titleKm', e.target.value)}
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                            />
                            <input
                              placeholder="Description / Quote (EN) / Value"
                              value={item.descEn || item.textEn || item.quoteEn || item.value || ''}
                              onChange={(e) => updateItemField(idx, item.textEn !== undefined ? 'textEn' : item.quoteEn !== undefined ? 'quoteEn' : item.value !== undefined ? 'value' : 'descEn', e.target.value)}
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                            />
                            <input
                              placeholder="Description / Quote (KM)"
                              value={item.descKm || item.textKm || item.quoteKm || ''}
                              onChange={(e) => updateItemField(idx, item.textKm !== undefined ? 'textKm' : item.quoteKm !== undefined ? 'quoteKm' : 'descKm', e.target.value)}
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                            />
                            <input
                              placeholder="Badge (EN, optional)"
                              value={item.badgeEn || ''}
                              onChange={(e) => updateItemField(idx, 'badgeEn', e.target.value)}
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                            />
                            <input
                              placeholder="Badge (KM, optional)"
                              value={item.badgeKm || ''}
                              onChange={(e) => updateItemField(idx, 'badgeKm', e.target.value)}
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-khmer"
                            />
                            <input
                              placeholder="Button Label (EN, optional)"
                              value={item.ctaLabelEn || ''}
                              onChange={(e) => updateItemField(idx, 'ctaLabelEn', e.target.value)}
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                            />
                            <input
                              placeholder="Link URL (e.g. /news or /forms/...)"
                              value={item.url || ''}
                              onChange={(e) => updateItemField(idx, 'url', e.target.value)}
                              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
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
                  )}
                </div>
              )}
            </form>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Homepage Section"
        message={`Delete section "${deleteTarget?.sectionType}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/website/sections/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('Section deleted');
          if (editing?._id === deleteTarget._id) setEditing(null);
          setDeleteTarget(null);
          load();
        }}
      />
    </AdminShell>
  );
}
