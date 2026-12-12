'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  SquarePen,
  Trash2,
  History,
  RotateCcw,
  Eye,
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

const TEMPLATES = [
  'default', 'about', 'mission_vision', 'principal_message', 'program',
  'admissions', 'tuition_fees', 'facilities', 'faq', 'contact',
];

const EMPTY_PAGE = {
  title: { km: '', en: '' },
  slug: '',
  excerpt: { km: '', en: '' },
  content: { km: '', en: '' },
  featuredImage: '',
  bannerImage: '',
  template: 'default',
  layoutMode: 'standard',
  formSlug: '',
  status: 'published',
  seo: { metaTitle: { km: '', en: '' }, metaDescription: { km: '', en: '' } },
};

export default function PageManagementPage() {
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [pages, setPages] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [formsList, setFormsList] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [editing, setEditing] = useState(null);
  const [step, setStep] = useState(1);
  const [step1Error, setStep1Error] = useState(false);
  const [savingStep, setSavingStep] = useState(false);
  const [form, setForm] = useState(EMPTY_PAGE);
  const [blocks, setBlocks] = useState([createBlock('content')]);
  const [revisions, setRevisions] = useState([]);
  const [showRevisions, setShowRevisions] = useState(false);
  const [previewPage, setPreviewPage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadPages = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const res = await adminFetch(`/admin/website/pages?limit=20&page=${page}&search=${encodeURIComponent(debouncedSearch)}`);
      setPages(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load pages');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadPages();
  }, [page, debouncedSearch]);

  useEffect(() => {
    adminFetch('/admin/website/forms')
      .then((res) => setFormsList(res.data || []))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditing('new');
    setStep(1);
    setStep1Error(false);
    setForm(EMPTY_PAGE);
    setBlocks([createBlock('content')]);
    setShowRevisions(false);
  };

  const openEdit = (page) => {
    setEditing(page._id);
    setStep(1);
    setStep1Error(false);
    setForm({
      title: page.title || { km: '', en: '' },
      slug: page.slug || '',
      excerpt: page.excerpt || { km: '', en: '' },
      content: page.content || { km: '', en: '' },
      featuredImage: page.featuredImage || '',
      bannerImage: page.bannerImage || '',
      template: page.template || 'default',
      layoutMode: page.layoutMode || 'standard',
      formSlug: page.formSlug || '',
      status: page.status || 'draft',
      seo: page.seo || { metaTitle: { km: '', en: '' }, metaDescription: { km: '', en: '' } },
    });
    setBlocks(
      Array.isArray(page.contentBlocks) && page.contentBlocks.length > 0
        ? page.contentBlocks
        : htmlToInitialBlocks(page.content?.en, page.content?.km)
    );
    setShowRevisions(false);
  };

  const persistPage = async () => {
    const serializedContent = blocksToBilingualHtml(blocks);
    const payload = {
      ...form,
      content: serializedContent,
      contentBlocks: blocks,
    };
    let savedId = editing;
    if (editing === 'new') {
      const res = await adminFetch('/admin/website/pages', { method: 'POST', body: JSON.stringify(payload) });
      savedId = res.data?._id;
      if (savedId) setEditing(savedId);
    } else {
      await adminFetch(`/admin/website/pages/${editing}`, { method: 'PUT', body: JSON.stringify(payload) });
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
      await persistPage();
      loadPages();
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

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    const wasNew = editing === 'new';
    try {
      await persistPage();
      toast.success(wasNew ? 'Page created' : 'Page updated');
      setEditing(null);
      loadPages();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const loadRevisions = async (id) => {
    const res = await adminFetch(`/admin/website/pages/${id}/revisions`);
    setRevisions(res.data || []);
    setShowRevisions((v) => !v);
  };

  const restoreRevision = async (revId) => {
    await adminFetch(`/admin/website/pages/${editing}/revisions/${revId}/restore`, { method: 'POST' });
    toast.success('Revision restored');
    setEditing(null);
    loadPages();
  };

  return (
    <AdminShell
      title="Page Management"
      subtitle="Create unlimited bilingual CMS pages with visual blocks, templates & revisions"
      actions={
        !editing && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#4f46e5] text-white text-xs font-bold shadow-sm hover:opacity-95 transition"
          >
            <Plus className="w-4 h-4" /> New Page
          </button>
        )
      }
    >
      {editing ? (
        <div className="space-y-5">
          {/* WIZARD HEADER BAR */}
          <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" />
              {editing === 'new' ? 'Create Page' : 'Edit Page'}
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
                    step === 1 ? 'bg-[#0f172a] text-white' : 'bg-emerald-500 text-white'
                  }`}
                >
                  {step > 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
                </span>
                <span>Basic page settings</span>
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
                <span>Edit page content</span>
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
                    onClick={handleSave}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition"
                  >
                    Submit &amp; Save
                  </button>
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
                    <h2 className="text-base font-bold text-slate-900">1. Basic Page Settings</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure page banner image, bilingual titles, URL slug, template, and summary.
                    </p>
                    <span className="inline-block mt-2 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-bold">
                      Step 1 of 2
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                    <ImageUploadField
                      label="Featured Content Image"
                      folder="pages"
                      value={form.featuredImage}
                      onChange={(featuredImage) => setForm({ ...form, featuredImage })}
                    />
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                    <ImageUploadField
                      label="Header Banner Background Image (Optional)"
                      folder="pages"
                      value={form.bannerImage}
                      onChange={(bannerImage) => setForm({ ...form, bannerImage })}
                    />
                  </div>
                </div>

                <BilingualInput
                  label="Page Title"
                  required
                  showError={step1Error}
                  value={form.title}
                  onChange={(title) => setForm({ ...form, title })}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      URL Slug
                    </label>
                    <input
                      type="text"
                      value={form.slug}
                      onChange={(e) => setForm({ ...form, slug: e.target.value })}
                      placeholder="auto-generated"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Template
                    </label>
                    <select
                      value={form.template}
                      onChange={(e) => setForm({ ...form, template: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {TEMPLATES.map((t) => (
                        <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Page Layout
                    </label>
                    <select
                      value={form.layoutMode || 'standard'}
                      onChange={(e) => setForm({ ...form, layoutMode: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="standard">Standard Boxed</option>
                      <option value="wide">Wide Boxed</option>
                      <option value="landing">Landing Page (Open)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Attach Dynamic Form (Optional)
                    </label>
                    <select
                      value={form.formSlug || ''}
                      onChange={(e) => setForm({ ...form, formSlug: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="">Auto (Contact / Admissions template)</option>
                      {formsList.map((fm) => (
                        <option key={fm._id} value={fm.slug}>
                          {fm.title?.en || fm.slug} ({fm.slug})
                        </option>
                      ))}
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
                      <option value="published">Published</option>
                      <option value="scheduled">Scheduled</option>
                    </select>
                  </div>
                </div>

                <BilingualInput
                  label="Short Summary / Subtitle"
                  multiline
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
                  categoryLabel={form.template?.replace(/_/g, ' ')}
                  coverImage={form.featuredImage}
                  blocks={blocks}
                  onEditStep2={goToStep2}
                />
              </div>
            </div>
          ) : (
            <VisualBlockEditor
              blocks={blocks}
              onChange={setBlocks}
              titleEn={form.title?.en}
              titleKm={form.title?.km}
              excerptEn={form.excerpt?.en}
              categoryLabel={form.template?.replace(/_/g, ' ')}
              coverImage={form.featuredImage}
            />
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              placeholder="Search pages by title or slug..."
              className="w-full max-w-sm rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {/* {hasPermission('website.page.create') && (
              <button
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0a2558] text-white text-xs font-bold hover:bg-[#13387d] cursor-pointer"
              >
                <Plus className="w-4 h-4" /> New Page
              </button>
            )} */}
          </div>

          <ErrorBanner message={errorMsg} onRetry={loadPages} />

          {loadingList ? (
            <LoadingSkeleton rows={5} />
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5">Title (EN / KM)</th>
                  <th className="py-2.5">Slug</th>
                  <th className="py-2.5">Template</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pages.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState title="No pages found" message="Try clearing your search or create a new page." />
                    </td>
                  </tr>
                ) : (
                  pages.map((p) => (
                    <tr key={p._id} className="virtual-row hover:bg-slate-50">
                      <td className="py-3">
                        <div className="font-semibold text-slate-900">{p.title?.en}</div>
                        <div className="text-xs text-slate-500 font-khmer">{p.title?.km}</div>
                      </td>
                      <td className="py-3 font-mono text-xs text-slate-600">/{p.slug}</td>
                      <td className="py-3 text-xs text-slate-600">{p.template}</td>
                      <td className="py-3"><StatusBadge status={p.status} /></td>
                      <td className="py-3 text-right space-x-1">
                        {p.status === 'published' && (
                          <a
                            href={p.slug?.startsWith('programs-') ? `/programs/${p.slug.replace(/^programs-/, '')}` : `/${p.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex p-1.5 rounded-lg hover:bg-blue-50 text-[#1d6ef5]"
                            title="View Live Page"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button onClick={() => setPreviewPage(p)} className="p-1.5 rounded-lg hover:bg-slate-100" title="Mobile Preview">
                          <Eye className="w-4 h-4 text-slate-600" />
                        </button>
                        {hasPermission('website.page.edit') && (
                          <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-slate-100" title="Edit">
                            <SquarePen className="w-4 h-4 text-slate-500" />
                          </button>
                        )}
                        {hasPermission('website.page.delete') && (
                          <button onClick={() => setDeleteTarget(p)} className="p-1.5 rounded-lg hover:bg-rose-50" title="Delete">
                            <Trash2 className="w-4 h-4 text-rose-600" />
                          </button>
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

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Page"
        message={`Delete "${deleteTarget?.title?.en}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/website/pages/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Page deleted');
            setDeleteTarget(null);
            loadPages();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />

      <MobilePreviewModal
        open={Boolean(previewPage)}
        title={`Page Preview (${previewPage?.template || 'default'})`}
        onClose={() => setPreviewPage(null)}
        titleEn={previewPage?.title?.en}
        titleKm={previewPage?.title?.km}
        excerptEn={previewPage?.excerpt?.en}
        categoryLabel={previewPage?.template?.replace(/_/g, ' ') || 'Page'}
        coverImage={previewPage?.featuredImage}
        bodyHtml={previewPage?.content?.en}
        blocks={previewPage?.contentBlocks?.length ? previewPage.contentBlocks : null}
      />
    </AdminShell>
  );
}
