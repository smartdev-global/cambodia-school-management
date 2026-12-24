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
  Copy,
  Link2,
  X,
  AlertCircle,
  Monitor,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { HomepageStylePanel, DEFAULT_SECTION_STYLE, buildSectionPreviewStyle } from '@/components/admin/HomepageStylePanel';
import {
  HomepageItemsEditor,
  QuickPageUrlInput,
  createEmptyItemForType,
  AUTO_SYNCED_DYNAMIC_SECTIONS,
  CARD_ICON_OPTIONS,
  ICON_COLOR_PRESETS,
} from '@/components/admin/HomepageItemsEditor';
import { ConfirmModal, LoadingSkeleton, StatusBadge, ErrorBanner } from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl, stripDangerousHtml } from '@/lib/api';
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

const SECTION_LABELS = {
  hero_banner: 'Hero Banner',
  welcome_message: 'Welcome Message',
  about_school: 'About School',
  mission_vision: 'Mission & Vision',
  academic_programs: 'Academic Programs',
  school_facilities: 'STEM Labs & Facilities',
  why_choose_us: 'Why Choose Us',
  latest_news: 'Latest News',
  upcoming_events: 'Upcoming Events',
  gallery: 'Photo Gallery',
  testimonials: 'Testimonials',
  partners: 'Partners & Logos',
  contact_info: 'Contact & CTA',
  custom_cards: 'Custom Cards',
};

const SYNCED_PAGE_SLUGS = {
  mission_vision: '/mission-vision',
  about_school: '/about',
  school_facilities: '/facilities',
};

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
  hero_banner: 'Controls Hero Banner order/visibility. Active Hero Banners in Website → Banners override this section’s Title, Subtitle & Photo.',
  welcome_message: 'Intro highlight card with Subtitle pill, Title, Rich Description, optional Image, and CTA Button.',
  about_school: 'About School intro with Rich Description, optional Image, CTA Button, and up to 3 animated Stat Counters (Tab 3).',
  mission_vision: 'Mission & Vision section with Rich Description and Vision/Mission cards (Tab 3). Auto-syncs with About → Mission & Vision.',
  academic_programs: 'Program cards (Tab 3) with Title, Description, and clickable program page links.',
  school_facilities: 'Campus & Lab facilities cards (Tab 3). Auto-syncs with About → Facilities.',
  why_choose_us: 'Key school strengths & highlights cards (Tab 3).',
  latest_news: 'Automatically pulls your latest published articles from Content Management.',
  upcoming_events: 'Automatically pulls upcoming published events from Events Management.',
  gallery: 'Automatically pulls published photo albums from Gallery Management.',
  testimonials: 'Animated carousel of Parent / Student quotes (Tab 3).',
  partners: 'Scrolling Partner & Accreditation logos carousel (Tab 3).',
  contact_info: 'Full-width CTA banner with Subtitle, Title, Rich Description, optional Image, Highlight Items, and Website Settings contact info.',
  custom_cards: 'Flexible dynamic cards section with Images, Badges, Descriptions, and CTA links.',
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
      url: '/apply',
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

const BUILTIN_QUICK_PAGES = [
  { label: 'Online Admission (/apply)', url: '/apply' },
  { label: 'Parent & Student Portal (/portal)', url: '/portal' },
  { label: 'School Calendar (/calendar)', url: '/calendar' },
  { label: 'About Us (/about)', url: '/about' },
  { label: 'Mission & Vision (/mission-vision)', url: '/mission-vision' },
  { label: 'Programs (/programs)', url: '/programs' },
  { label: 'News & Updates (/news)', url: '/news' },
  { label: 'School Events (/events)', url: '/events' },
  { label: 'Photo Gallery (/gallery/photos)', url: '/gallery/photos' },
  { label: 'Teachers & Staff (/teachers)', url: '/teachers' },
  { label: 'Careers (/careers)', url: '/careers' },
  { label: 'Contact Us (/contact)', url: '/contact' },
  { label: 'Verify Certificate (/verify)', url: '/verify' },
];

const EMPTY_SECTION = {
  sectionType: 'custom_cards',
  title: { km: '', en: '' },
  subtitle: { km: '', en: '' },
  description: { km: '', en: '' },
  imageUrl: '',
  ctaLabel: { km: '', en: '' },
  ctaUrl: '',
  layout: { ...DEFAULT_LAYOUT },
  style: { ...DEFAULT_SECTION_STYLE },
  items: [],
  isVisible: true,
  status: 'published',
};

function normalizeEditingSection(sec) {
  return {
    ...EMPTY_SECTION,
    ...sec,
    title: { km: '', en: '', ...(sec.title || {}) },
    subtitle: { km: '', en: '', ...(sec.subtitle || {}) },
    description: { km: '', en: '', ...(sec.description || {}) },
    ctaLabel: { km: '', en: '', ...(sec.ctaLabel || {}) },
    layout: { ...DEFAULT_LAYOUT, ...(sec.layout || {}) },
    style: { ...DEFAULT_SECTION_STYLE, ...(sec.style || {}) },
    items: Array.isArray(sec.items) ? sec.items : [],
  };
}

export default function HomepageBuilderPage() {
  const { toast } = useToast();
  const [sections, setSections] = useState([]);
  const [quickPages, setQuickPages] = useState(BUILTIN_QUICK_PAGES);
  const [editing, setEditing] = useState(null);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [editorTab, setEditorTab] = useState('content'); // 'content' | 'layout' | 'items' | 'preview'
  const [descLang, setDescLang] = useState('en');
  const [previewLang, setPreviewLang] = useState('en');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState(null); // () => void
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const isDirty = useMemo(() => {
    if (!editing) return false;
    return JSON.stringify(editing) !== savedSnapshot;
  }, [editing, savedSnapshot]);

  const applyEditing = (sec, tab = 'content') => {
    const normalized = normalizeEditingSection(sec);
    setEditing(normalized);
    setSavedSnapshot(JSON.stringify(normalized));
    setEditorTab(tab);
  };

  const guardUnsaved = (action) => {
    if (isDirty) {
      setPendingSwitch(() => action);
    } else {
      action();
    }
  };

  const load = async (autoSelectFirst = false) => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const res = await adminFetch('/admin/website/sections?limit=50');
      const sorted = (res.data || []).sort((a, b) => (a.order || 0) - (b.order || 0));
      setSections(sorted);
      if (autoSelectFirst && sorted.length > 0) {
        applyEditing(sorted[0], 'content');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load homepage sections');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    load(true);
    adminFetch('/admin/website/pages?limit=100')
      .then((res) => {
        const cmsPages = (res.data || [])
          .filter((p) => p.slug)
          .map((p) => ({ label: `${p.title?.en || p.slug} (/${p.slug})`, url: `/${p.slug}` }));
        const seen = new Set(BUILTIN_QUICK_PAGES.map((p) => p.url));
        const merged = [...BUILTIN_QUICK_PAGES, ...cmsPages.filter((p) => !seen.has(p.url))];
        setQuickPages(merged);
      })
      .catch(() => {});
  }, []);

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((s) =>
      [s.sectionType, SECTION_LABELS[s.sectionType], s.title?.en, s.title?.km, s.subtitle?.en]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [sections, search]);

  const visibleCount = sections.filter((s) => s.isVisible).length;
  const hiddenCount = sections.length - visibleCount;

  const selectForEdit = (sec) => {
    guardUnsaved(() => applyEditing(sec, 'content'));
  };

  const startNewSectionWithType = (sectionType) => {
    const starter = STARTER_CARDS[sectionType] ? [...STARTER_CARDS[sectionType]] : [];
    const draft = normalizeEditingSection({
      ...EMPTY_SECTION,
      sectionType,
      title: { en: SECTION_LABELS[sectionType] || '', km: '' },
      items: starter,
    });
    setAddModalOpen(false);
    setEditing(draft);
    setSavedSnapshot('');
    setEditorTab('content');
  };

  const duplicateSection = async (sec) => {
    try {
      const { _id, createdAt, updatedAt, __v, ...rest } = sec;
      const res = await adminFetch('/admin/website/sections', {
        method: 'POST',
        body: JSON.stringify({
          ...rest,
          title: {
            en: `${sec.title?.en || SECTION_LABELS[sec.sectionType] || 'Section'} (Copy)`,
            km: sec.title?.km || '',
          },
          order: sections.length + 1,
        }),
      });
      toast.success('Section duplicated');
      if (res.data) applyEditing(res.data, 'content');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to duplicate section');
    }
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
        const next = { ...editing, isVisible: !sec.isVisible };
        setEditing(next);
        setSavedSnapshot(JSON.stringify(next));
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
      const payload = {
        sectionType: editing.sectionType,
        title: editing.title,
        subtitle: editing.subtitle,
        description: editing.description,
        imageUrl: editing.imageUrl || '',
        ctaLabel: editing.ctaLabel,
        ctaUrl: editing.ctaUrl,
        layout: editing.layout || DEFAULT_LAYOUT,
        style: editing.style || DEFAULT_SECTION_STYLE,
        items: editing.items || [],
        isVisible: editing.isVisible,
        status: editing.status,
      };
      if (editing._id) {
        const res = await adminFetch(`/admin/website/sections/${editing._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast.success(
          SYNCED_PAGE_SLUGS[editing.sectionType]
            ? `Section saved & synced with ${SYNCED_PAGE_SLUGS[editing.sectionType]}`
            : 'Section updated & published'
        );
        if (res.data) applyEditing(res.data, editorTab);
      } else {
        const res = await adminFetch('/admin/website/sections', {
          method: 'POST',
          body: JSON.stringify({ ...payload, order: sections.length + 1 }),
        });
        toast.success('Section added to homepage');
        if (res.data) applyEditing(res.data, editorTab);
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
    const next = [...(editing.items || []), createEmptyItemForType(editing.sectionType)];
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

  const isDynamicAutoSection = Boolean(AUTO_SYNCED_DYNAMIC_SECTIONS[editing?.sectionType]);

  return (
    <AdminShell
      title="Homepage Builder"
      subtitle="Visually organize, style, and preview homepage sections with live typography & layout controls"
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-xs transition"
          >
            <ExternalLink className="w-3.5 h-3.5" /> View Live Site
          </Link>
          <button
            type="button"
            onClick={() => guardUnsaved(() => setAddModalOpen(true))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5] hover:opacity-95 text-white text-xs font-bold shadow-sm transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Section
          </button>
        </div>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={() => load(true)} />
      {/* SUMMARY KPI BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-[#0a2558] text-[#facc15] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Total Sections</div>
            <div className="text-xl font-extrabold text-slate-900">{sections.length}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Visible on Homepage</div>
            <div className="text-xl font-extrabold text-slate-900">{visibleCount}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <EyeOff className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Hidden Sections</div>
            <div className="text-xl font-extrabold text-slate-900">{hiddenCount}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: VISUAL SECTION OUTLINE */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Sections Outline</h2>
              <p className="text-[11px] text-slate-500">Drag to reorder or click to edit</p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold">
              {filteredSections.length}
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter sections by title or type..."
              className="w-full rounded-xl border border-slate-200 pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
            />
          </div>

          {loadingList ? (
            <LoadingSkeleton rows={6} />
          ) : filteredSections.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500">No sections match your filter.</div>
          ) : (
            <div className="space-y-2 max-h-[72vh] overflow-y-auto pr-1">
              {filteredSections.map((sec, idx) => {
                const Icon = SECTION_ICONS[sec.sectionType] || LayoutGrid;
                const isSelected = editing?._id === sec._id;
                const isDragOver = dragOverId === sec._id;
                const syncedSlug = SYNCED_PAGE_SLUGS[sec.sectionType];
                return (
                  <div
                    key={sec._id}
                    draggable={!search}
                    onDragStart={() => setDraggedId(sec._id)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (draggedId && draggedId !== sec._id) setDragOverId(sec._id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === sec._id) setDragOverId(null);
                    }}
                    onDrop={() => handleDropSection(sec._id)}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    onClick={() => selectForEdit(sec)}
                    className={`group rounded-xl border p-3 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#1d6ef5] bg-blue-50/50 ring-2 ring-[#1d6ef5]/20 shadow-xs'
                        : isDragOver
                          ? 'border-dashed border-[#1d6ef5] bg-blue-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="mt-0.5 text-slate-300 group-hover:text-slate-500 cursor-grab shrink-0" title="Drag to reorder">
                          <GripVertical className="w-4 h-4" />
                        </div>
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isSelected ? 'bg-[#0a2558] text-[#facc15]' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold text-slate-400">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                              {SECTION_LABELS[sec.sectionType] || sec.sectionType}
                            </span>
                            <StatusBadge status={sec.status} />
                            {!sec.isVisible && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                Hidden
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold text-slate-900 truncate mt-1">
                            {sec.title?.en || SECTION_LABELS[sec.sectionType] || sec.sectionType}
                          </div>
                          {sec.title?.km && (
                            <div className="text-[11px] text-slate-400 font-khmer truncate">{sec.title.km}</div>
                          )}
                          {syncedSlug && (
                            <div className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold text-emerald-700">
                              <Link2 className="w-3 h-3" /> Syncs with {syncedSlug}
                            </div>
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
                          onClick={() => duplicateSection(sec)}
                          className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
                          title="Duplicate section"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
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
                Click any homepage section on the left to customize its content, typography, colors, spacing, or cards.
              </p>
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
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
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#1d6ef5]">
                      {editing._id ? 'Section Settings' : 'New Section'}
                    </span>
                    {isDirty && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                        <AlertCircle className="w-3 h-3" /> Unsaved changes
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {SECTION_LABELS[editing.sectionType] || editing.sectionType.replace(/_/g, ' ')}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => guardUnsaved(() => { setEditing(null); setSavedSnapshot(''); })}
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

              {/* 4-TAB NAVIGATION */}
              <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                {[
                  { id: 'content', label: '1. Content & Media' },
                  { id: 'layout', label: '2. Layout & Style' },
                  {
                    id: 'items',
                    label: isDynamicAutoSection
                      ? '3. Auto-Synced Source'
                      : `3. Cards / Items (${(editing.items || []).length})`,
                  },
                  { id: 'preview', label: '4. Live Preview' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEditorTab(tab.id)}
                    className={`flex-1 min-w-[110px] py-2 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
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
                            {SECTION_LABELS[st] || st.replace(/_/g, ' ')}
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

                  <div className="rounded-xl bg-blue-50/80 border border-blue-200/80 px-4 py-2.5 text-xs text-[#0a2558] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold">Section Guide: </span>
                      {SECTION_GUIDES[editing.sectionType] || 'Configure this section’s bilingual content and layout.'}
                    </div>
                    {editing.sectionType === 'hero_banner' && (
                      <Link
                        href="/admin/website/banners"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0a2558] text-white font-bold hover:bg-[#154296] transition shrink-0"
                      >
                        Manage Hero Banners →
                      </Link>
                    )}
                    {SYNCED_PAGE_SLUGS[editing.sectionType] && (
                      <Link
                        href={SYNCED_PAGE_SLUGS[editing.sectionType]}
                        target="_blank"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition shrink-0"
                      >
                        <Link2 className="w-3 h-3" /> Synced: {SYNCED_PAGE_SLUGS[editing.sectionType]}
                      </Link>
                    )}
                  </div>

                  <BilingualInput label="Section Title" value={editing.title} onChange={(title) => setEditing({ ...editing, title })} />
                  <BilingualInput label="Subtitle" value={editing.subtitle} onChange={(subtitle) => setEditing({ ...editing, subtitle })} />

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-xs font-semibold text-slate-700">Description</label>
                      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setDescLang('en')}
                          className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                            descLang === 'en' ? 'bg-[#0a2558] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          English (EN)
                        </button>
                        <button
                          type="button"
                          onClick={() => setDescLang('km')}
                          className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                            descLang === 'km' ? 'bg-[#0a2558] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          ភាសាខ្មែរ (KM)
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={6}
                      placeholder={
                        descLang === 'km'
                          ? 'សរសេរពិពណ៌នាជាភាសាខ្មែរ... (ចុច Enter ដើម្បីចុះបន្ទាត់ថ្មី)'
                          : 'Write description in English... (Press Enter for new paragraphs)'
                      }
                      value={editing.description?.[descLang] || ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          description: { ...(editing.description || { km: '', en: '' }), [descLang]: e.target.value },
                        })
                      }
                      className={`w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] ${
                        descLang === 'km' ? 'font-khmer' : ''
                      }`}
                    />
                  </div>

                  <ImageUploadField
                    label="Section Image (Optional)"
                    folder="homepage"
                    value={editing.imageUrl || ''}
                    onChange={(imageUrl) => setEditing({ ...editing, imageUrl })}
                  />

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#0a2558]">
                        Call-to-Action Button
                      </span>
                      <span className="text-[11px] text-slate-400">Optional link button for this section</span>
                    </div>
                    <BilingualInput
                      label="CTA Button Label"
                      value={editing.ctaLabel}
                      onChange={(ctaLabel) => setEditing({ ...editing, ctaLabel })}
                    />
                    <QuickPageUrlInput
                      label="CTA Destination URL"
                      value={editing.ctaUrl || ''}
                      onChange={(ctaUrl) => setEditing({ ...editing, ctaUrl })}
                      quickPages={quickPages}
                      placeholder="/apply"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: LAYOUT & STYLE (Pic 1 & Pic 2) */}
              {editorTab === 'layout' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0a2558]">
                        <Columns3 className="w-4 h-4 text-[#1d6ef5]" />
                        Columns &amp; Grid Alignment
                      </div>
                      <span className="text-[11px] text-slate-500">Applies to card grids</span>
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
                  </div>

                  {/* Pic 1 & Pic 2 Style & Spacing Panel */}
                  <HomepageStylePanel
                    value={editing.style}
                    onChange={(nextStyle) => setEditing({ ...editing, style: nextStyle })}
                  />
                </div>
              )}

              {/* TAB 3: SECTION-SPECIFIC CARDS / ITEMS */}
              {editorTab === 'items' && (
                <HomepageItemsEditor
                  sectionType={editing.sectionType}
                  items={editing.items || []}
                  starterCards={STARTER_CARDS[editing.sectionType]}
                  quickPages={quickPages}
                  onLoadStarter={() => setEditing({ ...editing, items: [...STARTER_CARDS[editing.sectionType]] })}
                  onAdd={addItemRow}
                  onUpdate={updateItemField}
                  onMove={moveItemRow}
                  onRemove={removeItemRow}
                />
              )}

              {/* TAB 4: LIVE PREVIEW */}
              {editorTab === 'preview' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0a2558]">
                      <Monitor className="w-4 h-4 text-[#1d6ef5]" /> Live Section Preview (before saving)
                    </div>
                    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setPreviewLang('en')}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          previewLang === 'en' ? 'bg-[#0a2558] text-white' : 'text-slate-600'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewLang('km')}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          previewLang === 'km' ? 'bg-[#0a2558] text-white' : 'text-slate-600'
                        }`}
                      >
                        ភាសាខ្មែរ
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 space-y-5">
                    <div
                      className={`${
                        (editing.layout?.headerAlign || 'center') === 'center'
                          ? 'text-center mx-auto'
                          : (editing.layout?.headerAlign || 'center') === 'right'
                            ? 'text-right ml-auto'
                            : 'text-left'
                      } max-w-2xl`}
                    >
                      {(editing.subtitle?.[previewLang] || editing.subtitle?.en) && (
                        <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#1d6ef5] mb-1">
                          {editing.subtitle?.[previewLang] || editing.subtitle?.en}
                        </span>
                      )}
                      <h3 className="text-xl font-extrabold text-[#0a2558]">
                        {editing.title?.[previewLang] || editing.title?.en || SECTION_LABELS[editing.sectionType]}
                      </h3>
                      {(editing.description?.[previewLang] || editing.description?.en) && (
                        <div
                          style={buildSectionPreviewStyle(editing.style)}
                          className="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-[#0a2558] [&_h3]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_p]:mb-2"
                          dangerouslySetInnerHTML={{
                            __html: stripDangerousHtml(editing.description?.[previewLang] || editing.description?.en || ''),
                          }}
                        />
                      )}
                      {editing.ctaUrl && (
                        <span className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-full bg-[#facc15] text-[#0a2558] text-xs font-extrabold">
                          {editing.ctaLabel?.[previewLang] || editing.ctaLabel?.en || 'Learn More'} →
                        </span>
                      )}
                    </div>

                    {editing.imageUrl && (
                      <img
                        src={resolveMediaUrl(editing.imageUrl)}
                        alt="Section preview"
                        className="w-full max-h-56 object-cover rounded-2xl border border-slate-200"
                      />
                    )}

                    {(editing.items || []).length > 0 && (
                      <div
                        className="grid gap-3"
                        style={{ gridTemplateColumns: `repeat(${Math.min(editing.layout?.columns ?? 3, Math.max(editing.items.length, 1))}, minmax(0, 1fr))` }}
                      >
                        {(editing.items || []).map((item, i) => {
                          const align = item.textAlign || editing.layout?.cardAlign || 'left';
                          const alignCls =
                            align === 'center'
                              ? 'text-center'
                              : align === 'right'
                                ? 'text-right'
                                : align === 'justify'
                                  ? 'text-justify'
                                  : 'text-left';
                          const iconOpt = CARD_ICON_OPTIONS.find((o) => o.key === item.icon);
                          const PreviewIcon = iconOpt?.icon || null;
                          const themePreset = ICON_COLOR_PRESETS.find((p) => p.key === (item.iconTheme || ''));
                          const iconBgCls = themePreset?.key ? themePreset.preview : 'bg-[#0a2558] text-[#facc15]';
                          return (
                            <div key={i} className={`rounded-xl bg-white border border-slate-200 p-4 shadow-xs space-y-1.5 ${alignCls}`}>
                              {PreviewIcon && item.icon !== 'none' && (
                                <div
                                  className={`w-9 h-9 rounded-xl ${iconBgCls} flex items-center justify-center mb-2 ${
                                    align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''
                                  }`}
                                >
                                  <PreviewIcon className="w-4 h-4" />
                                </div>
                              )}
                              {item.value && <div className="text-xl font-extrabold text-[#0a2558]">{item.value}</div>}
                              {(item.titleEn || item.labelEn || item.name) && (
                                <div
                                  style={item.titleColor ? { color: item.titleColor } : undefined}
                                  className="text-xs font-bold text-[#0a2558]"
                                >
                                  {previewLang === 'km'
                                    ? item.titleKm || item.labelKm || item.name || item.titleEn || item.labelEn
                                    : item.titleEn || item.labelEn || item.name}
                                </div>
                              )}
                              {(item.descEn || item.textEn || item.quoteEn) && (
                                <p
                                  style={item.textColor ? { color: item.textColor } : undefined}
                                  className="text-[11px] text-slate-600 line-clamp-3 whitespace-pre-line"
                                >
                                  {previewLang === 'km'
                                    ? item.descKm || item.textKm || item.quoteKm || item.descEn || item.textEn || item.quoteEn
                                    : item.descEn || item.textEn || item.quoteEn}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </form>
          )}
        </div>
      </div>

      {/* VISUAL ADD SECTION TEMPLATE PICKER MODAL */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#0a2558]">Add Homepage Section</h3>
                <p className="text-xs text-slate-500">Choose a ready-made section template to add to your homepage</p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto">
              {SECTION_TYPES.map((st) => {
                const Icon = SECTION_ICONS[st] || LayoutGrid;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => startNewSectionWithType(st)}
                    className="text-left p-4 rounded-2xl border border-slate-200 hover:border-[#1d6ef5] hover:bg-blue-50/40 transition flex items-start gap-3 cursor-pointer group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-[#0a2558] group-hover:text-[#facc15] text-slate-700 flex items-center justify-center shrink-0 transition">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 group-hover:text-[#0a2558]">
                        {SECTION_LABELS[st]}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{SECTION_GUIDES[st]}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* UNSAVED CHANGES GUARD MODAL */}
      <ConfirmModal
        open={Boolean(pendingSwitch)}
        title="Unsaved Changes"
        message="You have unsaved changes in this section. Discard them and continue?"
        onCancel={() => setPendingSwitch(null)}
        onConfirm={() => {
          const fn = pendingSwitch;
          setPendingSwitch(null);
          if (fn) fn();
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Homepage Section"
        message={`Delete section "${SECTION_LABELS[deleteTarget?.sectionType] || deleteTarget?.sectionType}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/website/sections/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('Section deleted');
          if (editing?._id === deleteTarget._id) {
            setEditing(null);
            setSavedSnapshot('');
          }
          setDeleteTarget(null);
          load();
        }}
      />
    </AdminShell>
  );
}
