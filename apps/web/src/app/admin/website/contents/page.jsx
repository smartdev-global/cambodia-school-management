'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  SquarePen,
  Trash2,
  CheckCircle,
  Send,
  History,
  RotateCcw,
  Eye,
  UploadCloud,
  ArrowLeft,
  ArrowRight,
  Check,
  Save,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal, EmptyState, LoadingSkeleton, ErrorBanner, PaginationBar } from '@/components/admin/AdminUi';
import dynamic from 'next/dynamic';
import {
  createBlock,
  htmlToInitialBlocks,
  blocksToBilingualHtml,
} from '@/components/admin/VisualBlockEditor';

const MobilePhoneFrame = dynamic(
  () => import('@/components/admin/MobilePreviewFrame').then((m) => m.MobilePhoneFrame),
  { ssr: false }
);
const MobilePreviewModal = dynamic(
  () => import('@/components/admin/MobilePreviewFrame').then((m) => m.MobilePreviewModal),
  { ssr: false }
);
const VisualBlockEditor = dynamic(
  () => import('@/components/admin/VisualBlockEditor').then((m) => m.VisualBlockEditor),
  { ssr: false, loading: () => <div className="h-48 rounded-xl bg-slate-100 animate-pulse" /> }
);
import { adminFetch } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDateTime } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

const EMPTY = {
  title: { km: '', en: '' },
  slug: '',
  excerpt: { km: '', en: '' },
  body: { km: '', en: '' },
  type: 'news',
  categoryId: '',
  featuredImage: '',
  status: 'draft',
};

export default function ContentManagementPage() {
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [approvalFilter, setApprovalFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [step, setStep] = useState(1);
  const [step1Error, setStep1Error] = useState(false);
  const [savingStep, setSavingStep] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [blocks, setBlocks] = useState([createBlock('content')]);
  const [revisions, setRevisions] = useState([]);
  const [showRevisions, setShowRevisions] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ limit: '20', page: String(page) });
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (statusFilter) qs.set('status', statusFilter);
      if (approvalFilter) qs.set('approvalStatus', approvalFilter);
      const [cRes, catRes] = await Promise.all([
        adminFetch(`/admin/website/contents?${qs.toString()}`),
        adminFetch('/admin/website/categories?limit=100'),
      ]);
      setItems(cRes.data || []);
      setMeta(cRes.meta || null);
      setCategories(catRes.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load contents');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    load();
  }, [page, debouncedSearch, statusFilter, approvalFilter]);

  const openCreate = () => {
    setEditing('new');
    setStep(1);
    setStep1Error(false);
    setForm(EMPTY);
    setBlocks([createBlock('content')]);
    setShowRevisions(false);
  };

  const openEdit = (item) => {
    setEditing(item._id);
    setStep(1);
    setStep1Error(false);
    setShowRevisions(false);
    setForm({
      title: item.title || { km: '', en: '' },
      slug: item.slug,
      excerpt: item.excerpt || { km: '', en: '' },
      body: item.body || { km: '', en: '' },
      type: item.type,
      categoryId: item.categoryId?._id || '',
      featuredImage: item.featuredImage || '',
      status: item.status,
    });
    setBlocks(
      Array.isArray(item.contentBlocks) && item.contentBlocks.length > 0
        ? item.contentBlocks
        : htmlToInitialBlocks(item.body?.en, item.body?.km)
    );
  };

  const persistContent = async () => {
    const serializedBody = blocksToBilingualHtml(blocks);
    const payload = {
      ...form,
      body: serializedBody,
      contentBlocks: blocks,
      categoryId: form.categoryId || null,
    };
    let savedId = editing;
    if (editing === 'new') {
      const res = await adminFetch('/admin/website/contents', { method: 'POST', body: JSON.stringify(payload) });
      savedId = res.data?._id;
      if (savedId) setEditing(savedId);
    } else {
      await adminFetch(`/admin/website/contents/${editing}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    return savedId;
  };

  const saveStep1 = async (advanceToStep2 = false) => {
    if (savingStep) return;
    if (!form.title?.en?.trim() || !form.title?.km?.trim()) {
      setStep1Error(true);
      toast.error('Please fill in all required fields');
      return;
    }
    setStep1Error(false);
    setSavingStep(true);
    const wasNew = editing === 'new';
    try {
      await persistContent();
      load();
      if (advanceToStep2) {
        toast.success('Step 1 saved — continuing to Step 2');
        setStep(2);
      } else {
        toast.success(wasNew ? 'Step 1 saved' : 'Step 1 updated');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingStep(false);
    }
  };

  const goToStep2 = () => saveStep1(true);

  const save = async (e, publishNow = false) => {
    if (e) e.preventDefault();
    const wasNew = editing === 'new';
    try {
      const savedId = await persistContent();
      if (publishNow && savedId && hasPermission('website.content.publish')) {
        if (hasPermission('website.content.approve')) {
          await adminFetch(`/admin/website/contents/${savedId}/approve`, {
            method: 'PATCH',
            body: JSON.stringify({ approvalStatus: 'approved' }),
          });
        }
        await adminFetch(`/admin/website/contents/${savedId}/publish`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'published' }),
        });
        toast.success('Content saved & published live!');
      } else {
        toast.success(wasNew ? 'Content created' : 'Content updated');
      }
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const submitForReview = async (id) => {
    try {
      await adminFetch(`/admin/website/contents/${id}/submit`, { method: 'PATCH' });
      toast.success('Content submitted for review');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const approve = async (id, approvalStatus) => {
    try {
      await adminFetch(`/admin/website/contents/${id}/approve`, {
        method: 'PATCH',
        body: JSON.stringify({ approvalStatus }),
      });
      toast.success(`Content ${approvalStatus}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const publish = async (id, status) => {
    try {
      await adminFetch(`/admin/website/contents/${id}/publish`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast.success(`Content ${status}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const loadRevisions = async (id) => {
    const res = await adminFetch(`/admin/website/contents/${id}/revisions`);
    setRevisions(res.data || []);
    setShowRevisions((v) => !v);
  };

  const restoreRevision = async (revId) => {
    await adminFetch(`/admin/website/contents/${editing}/revisions/${revId}/restore`, { method: 'POST' });
    toast.success('Content revision restored');
    setEditing(null);
    load();
  };

  const activeCategoryName =
    categories.find((c) => c._id === form.categoryId)?.name?.en || form.type || 'News';

  return (
    <AdminShell
      title="Content Management"
      subtitle="Manage news, articles & announcements with visual block builder & mobile preview"
      actions={
        !editing &&
        hasPermission('website.content.create') && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#4f46e5] text-white text-xs font-bold shadow-sm hover:opacity-95 transition"
          >
            <Plus className="w-4 h-4" /> New Article
          </button>
        )
      }
    >
      {editing ? (
        <div className="space-y-5">
          {/* WIZARD HEADER BAR (Pic 1 & Pic 3) */}
          <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" />
              {editing === 'new' ? 'Create Content' : 'Edit Content'}
            </button>

            <div className="flex items-center gap-3 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl transition ${
                  step === 1 ? 'text-slate-900 font-bold' : 'text-emerald-700'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold ${
                    step === 1
                      ? 'bg-[#0f172a] text-white'
                      : 'bg-emerald-500 text-white'
                  }`}
                >
                  {step > 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
                </span>
                <span>Basic information settings</span>
              </button>

              <span className="w-8 h-px bg-slate-200 hidden sm:inline-block" />

              <button
                type="button"
                onClick={goToStep2}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl transition ${
                  step === 2 ? 'text-slate-900 font-bold' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold ${
                    step === 2 ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  2
                </span>
                <span>Edit information content</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {editing !== 'new' && (
                <button
                  type="button"
                  onClick={() => loadRevisions(editing)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <History className="w-3.5 h-3.5" /> Revisions
                </button>
              )}
              {step === 1 ? (
                <>
                  <button
                    type="button"
                    disabled={savingStep}
                    onClick={() => saveStep1(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition disabled:opacity-60"
                  >
                    {savingStep ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Save Step 1
                  </button>
                  <button
                    type="button"
                    disabled={savingStep}
                    onClick={goToStep2}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition disabled:opacity-60"
                  >
                    {savingStep ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                      </>
                    ) : (
                      <>
                        Next: Edit Content <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Back to Basic Info
                  </button>
                  <button
                    type="button"
                    onClick={(e) => save(e, false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm transition"
                  >
                    Save Draft
                  </button>
                  {hasPermission('website.content.publish') && (
                    <button
                      type="button"
                      onClick={(e) => save(e, true)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
                    >
                      Save &amp; Publish Live
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {showRevisions && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-sm">
              <h3 className="text-xs font-bold uppercase text-slate-500">Revision History</h3>
              {revisions.length === 0 ? (
                <p className="text-xs text-slate-500">No revisions recorded yet.</p>
              ) : (
                revisions.map((rev) => (
                  <div key={rev._id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
                    <span>Version {rev.version} • {formatDateTime(rev.createdAt)}</span>
                    <button
                      type="button"
                      onClick={() => restoreRevision(rev._id)}
                      className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline"
                    >
                      <RotateCcw className="w-3 h-3" /> Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {step === 1 ? (
            /* STEP 1: BASIC INFORMATION + LIVE MOBILE PREVIEW (Pic 1) */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  goToStep2();
                }}
                className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#0f172a] text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                    01
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">1. Basic Information Settings</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure article cover image, bilingual titles, category, and summary before designing the visual layout.
                    </p>
                    <span className="inline-block mt-2 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-bold">
                      Step 1 of 2
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                  <ImageUploadField
                    label="Article Cover Image"
                    folder="contents"
                    value={form.featuredImage}
                    onChange={(featuredImage) => setForm({ ...form, featuredImage })}
                  />
                </div>

                <BilingualInput
                  label="Article Title"
                  required
                  showError={step1Error}
                  placeholderEn="e.g. Robotics Competition Winners 2026"
                  placeholderKm="ចំណងជើងអត្ថបទជាភាសាខ្មែរ..."
                  value={form.title}
                  onChange={(title) => setForm({ ...form, title })}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Category
                    </label>
                    <select
                      value={form.categoryId}
                      onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="">-- Uncategorized --</option>
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>{c.name?.en}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Type
                    </label>
                    <select
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="news">News</option>
                      <option value="announcement">Announcement</option>
                      <option value="article">Article</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Status
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="draft">Draft</option>
                      {hasPermission('website.content.publish') && <option value="published">Published</option>}
                      {hasPermission('website.content.publish') && <option value="scheduled">Scheduled</option>}
                    </select>
                  </div>
                </div>

                <BilingualInput
                  label="Short Summary / Subtitle"
                  multiline
                  placeholderEn="Brief summary shown on the article card and below the headline..."
                  placeholderKm="សេចក្តីសង្ខេបខ្លីៗ..."
                  value={form.excerpt}
                  onChange={(excerpt) => setForm({ ...form, excerpt })}
                />

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition"
                  >
                    Continue to Visual Content Editor <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>

              <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Live Mobile Preview
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">iPhone 16 Pro</span>
                </div>
                <MobilePhoneFrame
                  compact
                  titleEn={form.title?.en}
                  titleKm={form.title?.km}
                  categoryLabel={activeCategoryName}
                  coverImage={form.featuredImage}
                  blocks={blocks}
                  onEditStep2={goToStep2}
                />
              </div>
            </div>
          ) : (
            /* STEP 2: VISUAL BLOCK CONTENT EDITOR (Pic 3) */
            <VisualBlockEditor
              blocks={blocks}
              onChange={setBlocks}
              titleEn={form.title?.en}
              titleKm={form.title?.km}
              excerptEn={form.excerpt?.en}
              categoryLabel={activeCategoryName}
              coverImage={form.featuredImage}
            />
          )}
        </div>
      ) : (
        /* LIST TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <input
              type="text"
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              placeholder="Search articles by title..."
              className="w-full sm:max-w-xs rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex flex-wrap gap-1.5">
              {['', 'published', 'draft', 'scheduled'].map((st) => (
                <button
                  key={st || 'all'}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
                    statusFilter === st ? 'bg-[#0f172a] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {st || 'All Status'}
                </button>
              ))}
              <button
                onClick={() => setApprovalFilter((prev) => (prev === 'pending_review' ? '' : 'pending_review'))}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  approvalFilter === 'pending_review' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                Pending Review
              </button>
            </div>
          </div>

          <ErrorBanner message={errorMsg} onRetry={load} />
          {loadingList ? (
            <LoadingSkeleton rows={5} />
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5">Title</th>
                  <th className="py-2.5">Type</th>
                  <th className="py-2.5">Approval</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5 text-right">Workflow &amp; Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState title="No articles found" message="Try clearing filters or create a new article." />
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item._id} className="virtual-row hover:bg-slate-50">
                      <td className="py-3">
                        <div className="font-semibold text-slate-900">{item.title?.en}</div>
                        <div className="text-xs text-slate-500 font-khmer">{item.title?.km}</div>
                      </td>
                      <td className="py-3 capitalize text-xs">{item.type}</td>
                      <td className="py-3"><StatusBadge status={item.approvalStatus} /></td>
                      <td className="py-3"><StatusBadge status={item.status} /></td>
                      <td className="py-3 text-right space-x-1">
                        {item.status === 'published' && item.approvalStatus === 'approved' && (
                          <a
                            href={item.type === 'program' ? `/programs/${item.slug}` : `/news/${item.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex p-1.5 rounded-lg hover:bg-blue-50 text-[#1d6ef5]"
                            title="View Live"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button onClick={() => setPreviewItem(item)} className="p-1.5 rounded-lg hover:bg-slate-100" title="Mobile Preview">
                          <Eye className="w-4 h-4 text-slate-600" />
                        </button>
                        {hasPermission('website.content.edit') && (item.approvalStatus === 'draft' || item.approvalStatus === 'rejected') && (
                          <button onClick={() => submitForReview(item._id)} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100">
                            <UploadCloud className="w-3.5 h-3.5" /> Submit
                          </button>
                        )}
                        {hasPermission('website.content.approve') && item.approvalStatus !== 'approved' && (
                          <button onClick={() => approve(item._id, 'approved')} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">
                            <CheckCircle className="w-3.5 h-3.5" /> Approve
                          </button>
                        )}
                        {hasPermission('website.content.publish') && (
                          <button
                            onClick={() => publish(item._id, item.status === 'published' ? 'draft' : 'published')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold"
                          >
                            <Send className="w-3.5 h-3.5" /> {item.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                        )}
                        {hasPermission('website.content.edit') && (
                          <>
                            <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg hover:bg-slate-100" title="Edit">
                              <SquarePen className="w-4 h-4 text-slate-500" />
                            </button>
                            <button onClick={() => setDeleteTarget(item)} className="p-1.5 rounded-lg hover:bg-rose-50" title="Delete">
                              <Trash2 className="w-4 h-4 text-rose-600" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          )}
          <PaginationBar meta={meta} onPageChange={setPage} />
        </div>
      )}

      {/* PIC 2 MOBILE FRAME PREVIEW MODAL */}
      <MobilePreviewModal
        open={Boolean(previewItem)}
        title="Content Management"
        onClose={() => setPreviewItem(null)}
        titleEn={previewItem?.title?.en}
        titleKm={previewItem?.title?.km}
        excerptEn={previewItem?.excerpt?.en}
        categoryLabel={previewItem?.categoryId?.name?.en || previewItem?.type}
        coverImage={previewItem?.featuredImage}
        bodyHtml={previewItem?.body?.en}
        blocks={previewItem?.contentBlocks?.length ? previewItem.contentBlocks : null}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Content"
        message={`Delete "${deleteTarget?.title?.en}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/website/contents/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Deleted');
            setDeleteTarget(null);
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </AdminShell>
  );
}
