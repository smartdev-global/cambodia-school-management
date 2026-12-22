'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  SquarePen,
  Search,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Save,
  Monitor,
  Smartphone,
  Eye,
  Sparkles,
  GraduationCap,
  ArrowRight,
  Users,
  Building2,
  Trophy,
  ShieldCheck,
  Image as ImageIcon,
  GripVertical,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal, EmptyState, LoadingSkeleton, ErrorBanner } from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const INITIAL = {
  title: { km: '', en: '' },
  highlightTitle: { km: '', en: '' },
  tagline: { km: '', en: '' },
  subtitle: { km: '', en: '' },
  imageUrl: '',
  mobileImageUrl: '',
  ctaLabel: { km: 'ស្វែងយល់អំពីសាលា', en: 'Discover Our School' },
  ctaUrl: '/admissions',
  secondaryCtaLabel: { km: 'ស្វែងយល់បន្ថែម', en: 'Explore Campus' },
  secondaryCtaUrl: '/about',
  badgeText: { km: '', en: '' },
  placement: 'hero',
  order: 1,
  status: 'published',
};

function bannerToForm(b) {
  return {
    title: b.title || { km: '', en: '' },
    highlightTitle: b.highlightTitle || { km: '', en: '' },
    tagline: b.tagline || { km: '', en: '' },
    subtitle: b.subtitle || { km: '', en: '' },
    imageUrl: b.imageUrl || '',
    mobileImageUrl: b.mobileImageUrl || '',
    ctaLabel: b.ctaLabel || { km: '', en: '' },
    ctaUrl: b.ctaUrl || '/admissions',
    secondaryCtaLabel: b.secondaryCtaLabel || { km: '', en: '' },
    secondaryCtaUrl: b.secondaryCtaUrl || '/about',
    badgeText: b.badgeText || { km: '', en: '' },
    placement: b.placement || 'hero',
    order: b.order ?? 1,
    status: b.status || 'published',
  };
}

export default function BannerManagementPage() {
  const { toast } = useToast();
  const [banners, setBanners] = useState([]);
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('list'); // 'list' | 'editor'
  const [editingId, setEditingId] = useState(null); // null | 'new' | bannerId
  const [form, setForm] = useState(INITIAL);
  const [previewLang, setPreviewLang] = useState('en');
  const [showDualPreview, setShowDualPreview] = useState(true);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [draggedId, setDraggedId] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [dragOverId, setDragOverId] = useState(null);

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const res = await adminFetch('/admin/website/banners?limit=50');
      setBanners(res.data || []);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to load banners');
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const filteredBanners = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return banners;
    return banners.filter((b) =>
      [b.title?.en, b.title?.km, b.subtitle?.en, b.subtitle?.km, b.placement]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [banners, search]);

  const quickPickImages = useMemo(() => {
    const urls = [];
    banners.forEach((b) => {
      if (b.imageUrl && !urls.includes(b.imageUrl)) urls.push(b.imageUrl);
      if (b.mobileImageUrl && !urls.includes(b.mobileImageUrl)) urls.push(b.mobileImageUrl);
    });
    return urls.slice(0, 6);
  }, [banners]);

  const openNew = () => {
    setEditingId('new');
    setForm({ ...INITIAL, order: banners.length + 1 });
    setShowErrors(false);
    setMode('editor');
  };

  const openEdit = (b) => {
    setEditingId(b._id);
    setForm(bannerToForm(b));
    setShowErrors(false);
    setMode('editor');
  };

  const openEditAll = () => {
    if (banners.length > 0) {
      openEdit(banners[0]);
    } else {
      openNew();
    }
  };

  const persistOrder = async (reordered) => {
    const withOrder = reordered.map((b, i) => ({ ...b, order: i + 1 }));
    setBanners(withOrder);
    if (editingId && editingId !== 'new') {
      const current = withOrder.find((b) => b._id === editingId);
      if (current) setForm((prev) => ({ ...prev, order: current.order }));
    }
    try {
      await adminFetch('/admin/website/banners/reorder', {
        method: 'PUT',
        body: JSON.stringify({
          items: withOrder.map((b) => ({ id: b._id, order: b.order })),
        }),
      });
      toast.success('Banner order updated');
    } catch (err) {
      toast.error(err.message);
      load();
    }
  };

  const moveBanner = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= banners.length) return;
    const reordered = [...banners];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    await persistOrder(reordered);
  };

  const handleDropReorder = async (targetId) => {
    setDragOverId(null);
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const fromIdx = banners.findIndex((b) => b._id === draggedId);
    const toIdx = banners.findIndex((b) => b._id === targetId);
    setDraggedId(null);
    if (fromIdx === -1 || toIdx === -1) return;
    const reordered = [...banners];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    await persistOrder(reordered);
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setShowErrors(true);
    if (!form.title?.en?.trim() || !form.title?.km?.trim() || !form.imageUrl) {
      toast.error('Please fill in all required banner fields');
      return;
    }
    setSaving(true);
    try {
      if (editingId && editingId !== 'new') {
        await adminFetch(`/admin/website/banners/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        toast.success('Banner updated & published');
      } else {
        const res = await adminFetch('/admin/website/banners', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        if (res.data?._id) setEditingId(res.data._id);
        toast.success('Banner created & published');
      }
      setShowErrors(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const pTitle = form.title?.[previewLang] || form.title?.en || 'Building';
  const pHighlight = form.highlightTitle?.[previewLang] || form.highlightTitle?.en || '';
  const pTagline = form.tagline?.[previewLang] || form.tagline?.en || 'Inspiring Excellence,';
  const pSubtitle = form.subtitle?.[previewLang] || form.subtitle?.en || 'A world-class education for a brighter tomorrow.';
  const pCta = form.ctaLabel?.[previewLang] || form.ctaLabel?.en || 'Discover Our School';
  const pSecCta = form.secondaryCtaLabel?.[previewLang] || form.secondaryCtaLabel?.en || 'Explore Campus';
  const pBadge = form.badgeText?.[previewLang] || form.badgeText?.en || '';

  return (
    <AdminShell
      title="Banner Management"
      subtitle="Manage hero & promotional banners with separate Website & App background images and live dual-platform preview"
      actions={
        mode === 'list' ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openEditAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <SquarePen className="w-3.5 h-3.5 text-[#1d6ef5]" /> Edit Banners
            </button>
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5] text-white text-xs font-bold shadow-sm hover:opacity-95 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Banner
            </button>
          </div>
        ) : null
      }
    >
      {mode === 'list' ? (
        /* PIC 3: TABLE / LIST VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-md">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search banner title or description..."
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
                />
              </div>
              <span className="text-xs text-slate-400 whitespace-nowrap hidden sm:inline">
                {filteredBanners.length} {filteredBanners.length === 1 ? 'banner' : 'banners'} • Drag rows or use ↑↓ to reorder
              </span>
            </div>
          </div>

          {loadingList ? (
            <div className="p-6">
              <LoadingSkeleton rows={4} />
            </div>
          ) : filteredBanners.length === 0 ? (
            <div className="p-10">
              <EmptyState title="No banners found" subtitle="Click New Banner to create your first hero or promo banner." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                    <th className="py-3 px-4 w-20">Order</th>
                    <th className="py-3 px-4">Website Background Image</th>
                    <th className="py-3 px-4">App Background Image</th>
                    <th className="py-3 px-4">Banner Title</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Placement &amp; Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredBanners.map((b, idx) => (
                    <tr
                      key={b._id}
                      draggable={!search}
                      onDragStart={() => setDraggedId(b._id)}
                      onDragOver={(e) => {
                        if (search) return;
                        e.preventDefault();
                        if (dragOverId !== b._id) setDragOverId(b._id);
                      }}
                      onDragLeave={() => {
                        if (dragOverId === b._id) setDragOverId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropReorder(b._id);
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverId(null);
                      }}
                      className={`transition ${
                        draggedId === b._id
                          ? 'opacity-45 bg-blue-50/40'
                          : dragOverId === b._id
                            ? 'bg-blue-50/70 ring-2 ring-inset ring-[#1d6ef5]/50'
                            : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          {!search && (
                            <GripVertical className="w-4 h-4 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing shrink-0" />
                          )}
                          <span className="w-6 text-center font-bold text-slate-500">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {!search && (
                            <div className="flex flex-col">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveBanner(idx, -1)}
                                className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-25 cursor-pointer"
                                title="Move up"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === filteredBanners.length - 1}
                                onClick={() => moveBanner(idx, 1)}
                                className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-25 cursor-pointer"
                                title="Move down"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="w-24 h-14 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
                          {b.imageUrl ? (
                            <img src={resolveMediaUrl(b.imageUrl)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-slate-300" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="w-24 h-14 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center relative">
                          {b.mobileImageUrl || b.imageUrl ? (
                            <img
                              src={resolveMediaUrl(b.mobileImageUrl || b.imageUrl)}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-slate-300" />
                          )}
                          {!b.mobileImageUrl && b.imageUrl && (
                            <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/60 text-white text-[9px] font-semibold">
                              Auto
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-[200px]">
                        <div className="font-bold text-slate-900 truncate">
                          {b.title?.en} {b.highlightTitle?.en ? `(${b.highlightTitle.en})` : ''}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">{b.title?.km}</div>
                      </td>
                      <td className="py-3.5 px-4 max-w-[240px]">
                        <p className="text-slate-600 line-clamp-2">{b.subtitle?.en || b.tagline?.en || '—'}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#1d6ef5] text-[10px] font-bold uppercase">
                            {b.placement || 'hero'}
                          </span>
                          <StatusBadge status={b.status} />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Edit banner"
                            onClick={() => openEdit(b)}
                            className="p-2 rounded-lg hover:bg-blue-50 text-slate-500 hover:text-[#1d6ef5] transition cursor-pointer"
                          >
                            <SquarePen className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            title="Delete banner"
                            onClick={() => setDeleteTarget(b)}
                            className="p-2 rounded-lg hover:bg-rose-50 text-rose-500 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* PIC 4: SPLIT EDITOR + DUAL-PLATFORM REAL-TIME PREVIEW */
        <div className="space-y-5">
          {/* Top Action Header */}
          <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <button
              type="button"
              onClick={() => setMode('list')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Banner List
            </button>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setPreviewLang('en')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    previewLang === 'en' ? 'bg-[#0a2558] text-white shadow-sm' : 'text-slate-600'
                  }`}
                >
                  English (EN)
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLang('km')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    previewLang === 'km' ? 'bg-[#0a2558] text-white shadow-sm' : 'text-slate-600'
                  }`}
                >
                  ភាសាខ្មែរ (KM)
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowDualPreview((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" /> {showDualPreview ? 'Hide Preview' : 'Dual Preview'}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5] text-white text-xs font-bold shadow-sm hover:opacity-95 transition cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save & Publish'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT COLUMN: BANNER LIST */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Banner List</h2>
                  <p className="text-[11px] text-slate-400">{banners.length} items • Drag to reorder or click to edit</p>
                </div>
                <button
                  type="button"
                  onClick={openNew}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#1d6ef5] hover:bg-blue-100 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>

              <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                {editingId === 'new' && (
                  <div className="p-3 rounded-xl border-2 border-[#1d6ef5] bg-blue-50/60 flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-white border border-blue-200 flex items-center justify-center text-[#1d6ef5] shrink-0">
                      <Plus className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0a2558]">New Banner</div>
                      <div className="text-[11px] text-slate-500 truncate">{form.title?.en || 'Unsaved draft'}</div>
                    </div>
                  </div>
                )}

                {banners.map((b, idx) => {
                  const isSelected = editingId === b._id;
                  const isDragging = draggedId === b._id;
                  const isDragOver = dragOverId === b._id && draggedId !== b._id;
                  return (
                    <div
                      key={b._id}
                      draggable
                      onDragStart={() => setDraggedId(b._id)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverId !== b._id) setDragOverId(b._id);
                      }}
                      onDragLeave={() => {
                        if (dragOverId === b._id) setDragOverId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropReorder(b._id);
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverId(null);
                      }}
                      onClick={() => openEdit(b)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openEdit(b);
                        }
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition flex items-center gap-2.5 cursor-pointer select-none ${
                        isDragging
                          ? 'opacity-45 border-[#1d6ef5] bg-blue-50/40'
                          : isDragOver
                            ? 'border-dashed border-2 border-[#1d6ef5] bg-blue-50/80 shadow-sm'
                            : isSelected
                              ? 'border-[#1d6ef5] bg-blue-50/60 shadow-sm'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <GripVertical className="w-4 h-4 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing shrink-0" />
                      <span className="text-[11px] font-bold text-slate-400 w-5 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        {b.imageUrl && (
                          <img src={resolveMediaUrl(b.imageUrl)} alt="" className="w-full h-full object-cover pointer-events-none" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-900 truncate">{b.title?.en}</div>
                        <div className="text-[11px] text-slate-500 truncate">{b.subtitle?.en || b.tagline?.en || b.placement}</div>
                        <div className="flex items-center gap-1 mt-1">
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#1d6ef5] text-[9px] font-bold">WEB</span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-bold">APP</span>
                          <span className="ml-auto text-[10px] text-slate-400 capitalize">{b.status}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT COLUMN: BANNER EDITOR */}
            <form
              noValidate
              onSubmit={handleSubmit}
              className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-sm"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    {editingId === 'new' ? 'Create New Banner' : `Edit 「${form.title?.en || 'Banner'}」`}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[10px] font-bold uppercase">
                    {form.placement}
                  </span>
                </div>
                <StatusBadge status={form.status} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <BilingualInput
                  label="Banner Title (White)"
                  required
                  showError={showErrors}
                  value={form.title}
                  onChange={(title) => setForm({ ...form, title })}
                />
                <BilingualInput
                  label="Highlight Title (Gold Accent)"
                  value={form.highlightTitle}
                  onChange={(highlightTitle) => setForm({ ...form, highlightTitle })}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <BilingualInput
                  label="Top Tagline (e.g. Inspiring Excellence,)"
                  value={form.tagline}
                  onChange={(tagline) => setForm({ ...form, tagline })}
                />
                <BilingualInput
                  label="Floating Right Badge (Optional)"
                  value={form.badgeText}
                  onChange={(badgeText) => setForm({ ...form, badgeText })}
                />
              </div>

              <BilingualInput
                label="Subtitle / Description"
                multiline
                rows={2}
                value={form.subtitle}
                onChange={(subtitle) => setForm({ ...form, subtitle })}
              />

              {/* BACKGROUND IMAGES (WEBSITE & APP) */}
              <div className="space-y-3 pt-1">
                <div>
                  <h3 className="text-xs font-bold text-slate-800">
                    Background Images (Website &amp; App) <span className="text-rose-500">*</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">Upload separately for Website hero banner and Mobile/App view</p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <Monitor className="w-3.5 h-3.5 text-[#1d6ef5]" /> Website Background Image
                    </span>
                    {quickPickImages.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        {quickPickImages.map((url) => (
                          <button
                            key={url}
                            type="button"
                            onClick={() => setForm({ ...form, imageUrl: url })}
                            className={`w-8 h-8 rounded-md overflow-hidden border-2 transition cursor-pointer ${
                              form.imageUrl === url ? 'border-[#1d6ef5] ring-2 ring-[#1d6ef5]/25' : 'border-slate-200 opacity-75 hover:opacity-100'
                            }`}
                          >
                            <img src={resolveMediaUrl(url)} alt="" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <ImageUploadField
                    label="Website Hero Image"
                    required
                    showError={showErrors && !form.imageUrl}
                    folder="banners"
                    value={form.imageUrl}
                    onChange={(imageUrl) => setForm({ ...form, imageUrl })}
                  />
                </div>

                <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <Smartphone className="w-3.5 h-3.5 text-[#1d6ef5]" /> App / Mobile Background Image (Optional)
                    </span>
                    {quickPickImages.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        {quickPickImages.map((url) => (
                          <button
                            key={url}
                            type="button"
                            onClick={() => setForm({ ...form, mobileImageUrl: url })}
                            className={`w-8 h-8 rounded-md overflow-hidden border-2 transition cursor-pointer ${
                              form.mobileImageUrl === url ? 'border-[#1d6ef5] ring-2 ring-[#1d6ef5]/25' : 'border-slate-200 opacity-75 hover:opacity-100'
                            }`}
                          >
                            <img src={resolveMediaUrl(url)} alt="" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <ImageUploadField
                    label="Mobile / App Image (defaults to Website image if empty)"
                    folder="banners"
                    value={form.mobileImageUrl}
                    onChange={(mobileImageUrl) => setForm({ ...form, mobileImageUrl })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Placement</label>
                  <select
                    value={form.placement}
                    onChange={(e) => setForm({ ...form, placement: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="hero">Hero Slider</option>
                    <option value="promo">Promo Banner</option>
                    <option value="sidebar">Sidebar Banner</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={form.order}
                    onChange={(e) => setForm({ ...form, order: Number(e.target.value) || 1 })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 border-t border-slate-100">
                <div className="space-y-3">
                  <BilingualInput
                    label="Primary Button Label"
                    value={form.ctaLabel}
                    onChange={(ctaLabel) => setForm({ ...form, ctaLabel })}
                  />
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Button URL</label>
                    <input
                      type="text"
                      value={form.ctaUrl}
                      onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-3">
                  <BilingualInput
                    label="Secondary Button Label"
                    value={form.secondaryCtaLabel}
                    onChange={(secondaryCtaLabel) => setForm({ ...form, secondaryCtaLabel })}
                  />
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Secondary Button URL</label>
                    <input
                      type="text"
                      value={form.secondaryCtaUrl}
                      onChange={(e) => setForm({ ...form, secondaryCtaUrl: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMode('list')}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save & Publish'}
                </button>
              </div>
            </form>
          </div>

          {/* BOTTOM: DUAL-PLATFORM REAL-TIME PREVIEW */}
          {showDualPreview && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Dual-Platform Real-Time Preview</h3>
                  <p className="text-[11px] text-slate-400">
                    Website hero banner / Mobile App banner — updates live as you edit
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Live Preview ({previewLang.toUpperCase()})
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* WEBSITE PREVIEW */}
                <div className="lg:col-span-8 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span className="inline-flex items-center gap-1.5"><Monitor className="w-3.5 h-3.5" /> Website (Web)</span>
                    <span>Desktop Hero</span>
                  </div>
                  <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-md bg-slate-900">
                    <div className="bg-slate-100 px-3 py-2 flex items-center gap-1.5 border-b border-slate-200">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                      <span className="ml-2 text-[10px] text-slate-400 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                        school-website / home
                      </span>
                    </div>
                    <div className="relative min-h-[290px] bg-gradient-to-br from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white p-6 flex flex-col justify-between overflow-hidden">
                      {form.imageUrl && (
                        <img
                          src={resolveMediaUrl(form.imageUrl)}
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover object-center"
                        />
                      )}
                      <div
                        className={`absolute inset-0 ${
                          form.imageUrl
                            ? 'bg-gradient-to-r from-[#0a2558]/90 via-[#154296]/55 to-transparent'
                            : 'bg-gradient-to-r from-[#0a2558]/95 via-[#154296]/80 to-[#1d6ef5]/40'
                        }`}
                      />
                      <div className="relative z-10 max-w-md space-y-2">
                        {pTagline && (
                          <div className="text-[#facc15] font-bold italic text-sm flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" /> {pTagline}
                          </div>
                        )}
                        <div className="text-2xl font-extrabold leading-tight">
                          <span className="text-white">{pTitle}</span>
                          {pHighlight && <span className="block text-[#facc15]">{pHighlight}</span>}
                        </div>
                        <p className="text-[11px] text-blue-100 line-clamp-2">{pSubtitle}</p>
                        <div className="flex flex-wrap gap-2 pt-2">
                          <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#facc15] text-[#0a2558] text-[11px] font-extrabold">
                            <GraduationCap className="w-3 h-3" /> {pCta} <ArrowRight className="w-3 h-3" />
                          </span>
                          <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-black/30 border border-white/40 text-white text-[11px] font-semibold">
                            {pSecCta}
                          </span>
                        </div>
                      </div>

                      {pBadge && (
                        <div className="hidden sm:flex absolute right-6 top-1/2 -translate-y-1/2 z-10 w-24 h-24 rounded-full bg-[#0a2558]/55 backdrop-blur-md border border-white/25 items-center justify-center text-center p-2">
                          <span className="text-[11px] font-extrabold italic text-white whitespace-pre-line leading-tight">
                            {pBadge}
                          </span>
                        </div>
                      )}

                      <div className="relative z-10 mt-5 bg-white/95 rounded-xl px-3 py-2 grid grid-cols-4 gap-2 max-w-lg text-[#0a2558]">
                        {[
                          { icon: Users, label: 'Expert Teachers' },
                          { icon: Building2, label: 'Modern Facilities' },
                          { icon: Trophy, label: 'Global Curriculum' },
                          { icon: ShieldCheck, label: 'Safe Environment' },
                        ].map((it, i) => {
                          const Icon = it.icon;
                          return (
                            <div key={i} className="flex items-center gap-1.5">
                              <Icon className="w-3.5 h-3.5 text-[#1d6ef5] shrink-0" />
                              <span className="text-[9px] font-bold leading-tight">{it.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* MOBILE / APP PREVIEW */}
                <div className="lg:col-span-4 space-y-2 flex flex-col items-center">
                  <div className="w-full flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span className="inline-flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5" /> App / Mobile</span>
                    <span>Mobile Hero</span>
                  </div>
                  <div className="w-64 rounded-[2rem] border-4 border-slate-900 bg-slate-900 p-1.5 shadow-xl">
                    <div className="bg-white rounded-[1.5rem] overflow-hidden">
                      <div className="h-5 bg-slate-900 text-white text-[9px] font-bold flex items-center justify-center">
                        9:41
                      </div>
                      <div className="relative h-64 bg-gradient-to-br from-[#0a2558] to-[#1d6ef5] text-white p-4 flex flex-col justify-end overflow-hidden">
                        {(form.mobileImageUrl || form.imageUrl) && (
                          <img
                            src={resolveMediaUrl(form.mobileImageUrl || form.imageUrl)}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0a2558]/95 via-[#0a2558]/50 to-transparent" />
                        <div className="relative z-10 space-y-1.5">
                          {pTagline && <div className="text-[10px] font-bold italic text-[#facc15]">{pTagline}</div>}
                          <div className="text-base font-extrabold leading-tight">
                            {pTitle} {pHighlight && <span className="text-[#facc15]">{pHighlight}</span>}
                          </div>
                          <p className="text-[10px] text-blue-100 line-clamp-2">{pSubtitle}</p>
                          <div className="pt-1">
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#facc15] text-[#0a2558] text-[10px] font-extrabold">
                              {pCta} <ArrowRight className="w-2.5 h-2.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Banner"
        message={`Delete "${deleteTarget?.title?.en}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/website/banners/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('Banner deleted');
          if (editingId === deleteTarget._id) setMode('list');
          setDeleteTarget(null);
          load();
        }}
      />
    </AdminShell>
  );
}
