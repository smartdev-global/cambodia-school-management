'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Megaphone,
  X,
  ExternalLink,
  Link2,
  Plus,
  SquarePen,
  Trash2,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { LoadingSkeleton, ConfirmModal, ErrorBanner } from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const ImageUploadField = dynamic(
  () => import('@/components/admin/ImageUploadField').then((m) => m.ImageUploadField),
  { ssr: false }
);

const INITIAL_FORM = {
  title: { km: '', en: '' },
  targetSection: '*',
  imageUrl: '',
  linkType: 'internal',
  contentType: 'page',
  targetItemSlug: '',
  jumpUrl: '',
  ctaLabel: { km: 'ចុចដើម្បីមើលព័ត៌មានលម្អិត', en: 'Click to go to the details page' },
  showOncePerSession: true,
  order: 1,
  isActive: true,
};

const STATIC_TARGETS = [
  { value: '*', label: 'All Pages (Global Pop-up)' },
  { value: '/', label: 'Homepage (/)' },
  { value: '/news', label: 'News & Announcements (/news)' },
  { value: '/events', label: 'Events (/events)' },
  { value: '/teachers', label: 'Teachers & Staff (/teachers)' },
  { value: '/gallery/photos', label: 'Photo Gallery (/gallery/photos)' },
  { value: '/gallery/videos', label: 'Video Gallery (/gallery/videos)' },
  { value: '/documents', label: 'School Documents (/documents)' },
];

export default function AdsPopupsPage() {
  const { toast } = useToast();
  const [popups, setPopups] = useState([]);
  const [pages, setPages] = useState([]);
  const [contents, setContents] = useState([]);
  const [events, setEvents] = useState([]);
  const [formsList, setFormsList] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errorMsg, setErrorMsg] = useState('');

  const applyItemToForm = (item) => {
    setEditingId(item._id);
    setForm({
      title: item.title || { km: '', en: '' },
      targetSection: item.targetSection || '*',
      imageUrl: item.imageUrl || '',
      linkType: item.linkType || 'internal',
      contentType: item.contentType || 'page',
      targetItemSlug: item.targetItemSlug || item.jumpUrl || '',
      jumpUrl: item.jumpUrl || '',
      ctaLabel: item.ctaLabel || INITIAL_FORM.ctaLabel,
      showOncePerSession: item.showOncePerSession !== false,
      order: item.order ?? 1,
      isActive: item.isActive !== false,
    });
  };

  const loadAll = async (preserveSelection = false) => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const [popRes, pageRes, contRes, evRes, formRes] = await Promise.all([
        adminFetch('/admin/website/popups?limit=100'),
        adminFetch('/admin/website/pages?limit=100'),
        adminFetch('/admin/website/contents?limit=100'),
        adminFetch('/admin/website/events?limit=100'),
        adminFetch('/admin/website/forms'),
      ]);
      const loadedPopups = popRes.data || [];
      setPopups(loadedPopups);
      setPages(pageRes.data || []);
      setContents(contRes.data || []);
      setEvents(evRes.data || []);
      setFormsList(formRes.data || []);

      if (!preserveSelection && loadedPopups.length > 0) {
        applyItemToForm(loadedPopups[0]);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load pop-up ads');
      toast.error(err.message || 'Failed to load pop-up ads');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadAll(false);
  }, []);

  const targetSectionOptions = useMemo(() => {
    const seen = new Set(STATIC_TARGETS.map((t) => t.value));
    const dynamicPages = [];
    for (const p of pages) {
      const path = p.slug?.startsWith('programs-')
        ? `/programs/${p.slug.replace(/^programs-/, '')}`
        : `/${p.slug}`;
      if (!path || seen.has(path)) continue;
      seen.add(path);
      dynamicPages.push({ value: path, label: `${p.title?.en || p.slug} (${path})` });
    }
    return [...STATIC_TARGETS, ...dynamicPages];
  }, [pages]);

  const internalItems = useMemo(() => {
    if (form.contentType === 'page') {
      return pages.map((p) => ({
        slug: p.slug?.startsWith('programs-')
          ? `/programs/${p.slug.replace(/^programs-/, '')}`
          : `/${p.slug}`,
        label: `${p.title?.en || p.slug}`,
      }));
    }
    if (form.contentType === 'news') {
      return contents.map((c) => ({
        slug: `/news/${c.slug}`,
        label: `${c.title?.en || c.slug}`,
      }));
    }
    if (form.contentType === 'event') {
      return events.map((ev) => ({
        slug: `/events/${ev.slug}`,
        label: `${ev.title?.en || ev.slug}`,
      }));
    }
    if (form.contentType === 'form') {
      return formsList.map((fm) => ({
        slug: `/forms/${fm.slug}`,
        label: `${fm.title?.en || fm.slug}`,
      }));
    }
    return [];
  }, [form.contentType, pages, contents, events, formsList]);

  const handleTargetSectionChange = (nextSection) => {
    setForm((prev) => ({ ...prev, targetSection: nextSection }));
  };

  const resolvedJumpPreview =
    form.linkType === 'external'
      ? form.jumpUrl || 'https://...'
      : form.contentType === 'custom'
        ? form.jumpUrl || '/'
        : form.targetItemSlug || form.jumpUrl || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.imageUrl) {
      toast.error('Please upload or select a pop-up ad image');
      return;
    }
    const finalJumpUrl =
      form.linkType === 'external' || form.contentType === 'custom'
        ? form.jumpUrl.trim()
        : form.targetItemSlug || form.jumpUrl.trim();

    if (!finalJumpUrl) {
      toast.error('Please enter or select a destination link');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        jumpUrl: finalJumpUrl,
      };
      let saved = null;
      if (editingId) {
        const res = await adminFetch(`/admin/website/popups/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        saved = res?.data;
        toast.success('Ad pop-up updated');
      } else {
        const res = await adminFetch('/admin/website/popups', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        saved = res?.data;
        toast.success('Ad pop-up saved');
      }
      if (saved?._id) {
        applyItemToForm(saved);
      }
      await loadAll(true);
    } catch (err) {
      toast.error(err.message || 'Failed to save ad pop-up');
    } finally {
      setSaving(false);
    }
  };

  const openNewPopup = () => {
    setEditingId(null);
    setForm({ ...INITIAL_FORM, order: popups.length + 1 });
  };

  const togglePopupActive = async (item) => {
    const nextActive = item.isActive === false;
    setTogglingId(item._id);
    try {
      await adminFetch(`/admin/website/popups/${item._id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: nextActive }),
      });
      setPopups((prev) =>
        prev.map((p) => (p._id === item._id ? { ...p, isActive: nextActive } : p))
      );
      if (editingId === item._id) {
        setForm((prev) => ({ ...prev, isActive: nextActive }));
      }
      toast.success(nextActive ? 'Ad enabled on website' : 'Ad hidden from website');
    } catch (err) {
      toast.error(err.message || 'Failed to toggle status');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <AdminShell
      title="Ads Pop-ups Management"
      subtitle="Configure promotional pop-up overlays displayed as a slide carousel on targeted website sections"
      actions={
        <button
          type="button"
          onClick={openNewPopup}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add New Ad
        </button>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={() => loadAll(false)} />
      {loadingList ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <LoadingSkeleton rows={6} />
        </div>
      ) : (
      <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: LIVE MOBILE POP-UP PREVIEW */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-4">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#0a2558]">
              Live Pop-up Preview
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold">
              {form.targetSection === '*' ? 'All Pages' : form.targetSection}
            </span>
          </div>

          <div className="w-[260px] h-[500px] rounded-[38px] border-[7px] border-slate-900 bg-slate-100 relative overflow-hidden shadow-2xl flex items-center justify-center p-4">
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-20 h-4 rounded-full bg-slate-950 z-30" />
            <div className="absolute inset-0 p-4 pt-9 space-y-3 opacity-60 pointer-events-none">
              <div className="h-7 rounded-lg bg-white border border-slate-200 flex items-center px-2.5 justify-between">
                <div className="w-14 h-2.5 rounded bg-[#0a2558]/40" />
                <div className="w-10 h-3 rounded-full bg-[#facc15]/80" />
              </div>
              <div className="h-28 rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5]" />
              <div className="grid grid-cols-2 gap-2">
                <div className="h-20 rounded-xl bg-white border border-slate-200" />
                <div className="h-20 rounded-xl bg-white border border-slate-200" />
              </div>
            </div>
            <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] z-10" />

            <div className="relative z-20 w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-white/25">
              <button
                type="button"
                aria-label="Preview Close"
                className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              {form.imageUrl ? (
                <img
                  src={resolveMediaUrl(form.imageUrl)}
                  alt={form.title?.en || 'Ad Pop-up Preview'}
                  className="w-full h-56 object-cover bg-slate-100"
                />
              ) : (
                <div className="w-full h-56 bg-gradient-to-br from-[#0a2558] to-[#1d6ef5] flex flex-col items-center justify-center text-white/85 text-xs p-4 text-center">
                  <Megaphone className="w-8 h-8 text-[#facc15] mb-2" />
                  Upload an ad image on the right to preview
                </div>
              )}

              <div className="p-3 bg-white text-center">
                <span className="inline-block w-full py-2 px-3 rounded-xl bg-rose-600 text-white text-[11px] font-bold shadow-sm truncate">
                  {form.ctaLabel?.en || 'Click to go to the details page'}
                </span>
                <div className="text-[10px] text-slate-400 mt-1.5 truncate">
                  Target: {resolvedJumpPreview}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: POP-UP EDITOR FORM */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-extrabold text-[#0a2558]">
                Section Ad Pop-ups
              </h2>
              <p className="text-xs text-slate-500">
                Pop-up advertisement overlay displayed when visitors enter specific sections or all pages.
              </p>
            </div>
            {editingId && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                Saved &amp; Loaded
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <label className="md:col-span-3 text-xs font-bold text-slate-700">
              Target Section :
            </label>
            <div className="md:col-span-9">
              <select
                value={form.targetSection}
                onChange={(e) => handleTargetSectionChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
              >
                {targetSectionOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <BilingualInput
            label="Campaign Title (Admin Reference / Alt Text)"
            value={form.title}
            onChange={(title) => setForm({ ...form, title })}
          />

          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
            <ImageUploadField
              label="Ad Pop-up Image *"
              folder="popups"
              value={form.imageUrl}
              onChange={(imageUrl) => setForm({ ...form, imageUrl })}
            />
          </div>

          {/* Link Type Tabs: External Links | Internal Links */}
          <div className="rounded-2xl border border-slate-200 p-4 space-y-4">
            <div className="flex items-center gap-6 border-b border-slate-100 pb-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, linkType: 'external' })}
                className={`inline-flex items-center gap-1.5 text-xs font-bold pb-2 -mb-2.5 border-b-2 transition cursor-pointer ${
                  form.linkType === 'external'
                    ? 'border-rose-600 text-rose-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <ExternalLink className="w-3.5 h-3.5" /> External Links
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, linkType: 'internal' })}
                className={`inline-flex items-center gap-1.5 text-xs font-bold pb-2 -mb-2.5 border-b-2 transition cursor-pointer ${
                  form.linkType === 'internal'
                    ? 'border-rose-600 text-rose-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" /> Internal Links
              </button>
            </div>

            {form.linkType === 'external' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Enter jump link :
                </label>
                <input
                  type="url"
                  placeholder="https://example.com/promotion"
                  value={form.jumpUrl}
                  onChange={(e) => setForm({ ...form, jumpUrl: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Select Content Type :
                  </label>
                  <select
                    value={form.contentType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        contentType: e.target.value,
                        targetItemSlug: '',
                        jumpUrl: '',
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="page">CMS Page / Program</option>
                    <option value="news">News Article</option>
                    <option value="event">School Event</option>
                    <option value="form">Dynamic Form</option>
                    <option value="custom">Custom Internal Path</option>
                  </select>
                </div>

                {form.contentType === 'custom' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Custom Path :
                    </label>
                    <input
                      type="text"
                      placeholder="/admissions"
                      value={form.jumpUrl}
                      onChange={(e) => setForm({ ...form, jumpUrl: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Select Item to Link :
                    </label>
                    <select
                      value={form.targetItemSlug}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          targetItemSlug: e.target.value,
                          jumpUrl: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="">-- Choose Item --</option>
                      {internalItems.map((it, idx) => (
                        <option key={`${it.slug}-${idx}`} value={it.slug}>
                          {it.label} ({it.slug})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>

          <BilingualInput
            label="Button CTA Text"
            value={form.ctaLabel}
            onChange={(ctaLabel) => setForm({ ...form, ctaLabel })}
          />

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-6">
              <label className="inline-flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer">
                <span>Status :</span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, isActive: !form.isActive })}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                    form.isActive ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      form.isActive ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
                <span className={form.isActive ? 'text-emerald-600' : 'text-slate-400'}>
                  {form.isActive ? 'Active' : 'Inactive'}
                </span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showOncePerSession}
                  onChange={(e) => setForm({ ...form, showOncePerSession: e.target.checked })}
                />
                Show once per browser session
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold shadow-sm disabled:opacity-60 transition cursor-pointer"
            >
              {saving ? 'Saving...' : 'Submit'}
            </button>
          </div>
        </form>
      </div>

      {/* ALL ADS LIST WITH INLINE ON/OFF SWITCH */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-[#0a2558]">
              All Ads Pop-ups ({popups.length})
            </h2>
            <p className="text-xs text-slate-500">
              Multiple active ads for the same page automatically appear as a slide carousel. Toggle OFF to hide an ad from the website.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewPopup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> New Ad
          </button>
        </div>

        {popups.length === 0 ? (
          <p className="text-center text-xs text-slate-400 py-8">
            No ad pop-ups yet. Create your first ad above.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {popups
              .slice()
              .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
              .map((item) => {
                const isSelected = editingId === item._id;
                const isOn = item.isActive !== false;
                return (
                  <div
                    key={item._id}
                    className={`py-3.5 px-2 rounded-xl flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 transition ${
                      isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {item.imageUrl ? (
                        <img
                          src={resolveMediaUrl(item.imageUrl)}
                          alt={item.title?.en || 'Ad'}
                          className="w-20 h-14 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                        />
                      ) : (
                        <div className="w-20 h-14 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                          <Megaphone className="w-5 h-5 text-slate-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#0a2558] truncate">
                          {item.title?.en || item.title?.km || 'Untitled Ad'}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500">
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] font-bold">
                            {item.targetSection === '*' ? 'All Pages' : item.targetSection}
                          </span>
                          <span className="truncate max-w-[200px]">{item.jumpUrl || '/'}</span>
                          <span className="text-slate-400">Order #{item.order ?? 1}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 ml-auto">
                      <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <button
                          type="button"
                          disabled={togglingId === item._id}
                          onClick={() => togglePopupActive(item)}
                          aria-label={isOn ? 'Disable ad' : 'Enable ad'}
                          className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer disabled:opacity-60 ${
                            isOn ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                              isOn ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                        <span className={isOn ? 'text-emerald-600' : 'text-slate-400'}>
                          {isOn ? 'Active' : 'Hidden'}
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={() => applyItemToForm(item)}
                        title="Edit ad"
                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-blue-50 text-slate-700 hover:text-[#1d6ef5] cursor-pointer"
                      >
                        <SquarePen className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        title="Delete ad"
                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
      </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Ad Pop-up"
        message={`Delete "${deleteTarget?.title?.en || deleteTarget?.title?.km || 'this ad'}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/website/popups/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Ad pop-up deleted');
            if (editingId === deleteTarget._id) openNewPopup();
            setDeleteTarget(null);
            await loadAll(true);
          } catch (err) {
            toast.error(err.message || 'Failed to delete ad');
          }
        }}
      />
    </AdminShell>
  );
}
