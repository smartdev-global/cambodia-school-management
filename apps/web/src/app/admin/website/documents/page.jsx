'use client';

import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, SquarePen, Search, Save, FileText, ExternalLink, Eye } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal, EmptyState, LoadingSkeleton, ErrorBanner } from '@/components/admin/AdminUi';
import { FilePreviewModal } from '@/components/shared/FilePreviewModal';
import { adminFetch, getAttachmentUrl } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

const INITIAL = {
  title: { km: '', en: '' },
  description: { km: '', en: '' },
  category: 'academic',
  fileUrl: '',
  status: 'published',
};

export default function DocumentManagementPage() {
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const canManage = hasPermission('website.media.manage');
  const [docs, setDocs] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const res = await adminFetch('/admin/website/documents?limit=50');
      setDocs(res.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load documents');
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => { load(); }, []);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (!q) return true;
      return [d.title?.en, d.title?.km, d.description?.en, d.category]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q));
    });
  }, [docs, search, categoryFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.title?.en?.trim() || !form.title?.km?.trim() || !form.fileUrl) {
      toast.error('Please fill in all required document fields');
      return;
    }
    try {
      if (editingId) {
        await adminFetch(`/admin/website/documents/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        toast.success('Document updated');
      } else {
        await adminFetch('/admin/website/documents', { method: 'POST', body: JSON.stringify(form) });
        toast.success('Document added');
      }
      setForm(INITIAL);
      setEditingId(null);
      setShowErrors(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AdminShell title="Document Management" subtitle="Create, edit, publish, and delete school handbooks & forms">
      <ErrorBanner message={errorMsg} onRetry={load} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {canManage && (
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">{editingId ? 'Edit Document' : 'Add Document'}</h2>
            {editingId && (
              <button
                type="button"
                onClick={() => { setEditingId(null); setForm(INITIAL); setShowErrors(false); }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
          <BilingualInput label="Document Title" required showError={showErrors} value={form.title} onChange={(title) => setForm({ ...form, title })} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white">
                <option value="academic">Academic</option>
                <option value="admissions">Admissions</option>
                <option value="policy">Policy</option>
                <option value="calendar">Calendar</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white">
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
          <ImageUploadField
            label="Document File (PDF / Image)"
            required
            showError={showErrors}
            allowFile
            accept=".pdf,image/*"
            folder="documents"
            value={form.fileUrl}
            onChange={(fileUrl) => setForm({ ...form, fileUrl })}
          />
          <BilingualInput label="Description" multiline value={form.description} onChange={(description) => setForm({ ...form, description })} />
          <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition cursor-pointer shadow-sm">
            {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {editingId ? 'Save Changes' : 'Publish Document'}
          </button>
        </form>
        )}

        <div className={`${canManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex flex-wrap gap-1.5">
              {['all', 'academic', 'admissions', 'policy', 'calendar'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition cursor-pointer ${
                    categoryFilter === cat ? 'bg-[#0a2558] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search documents..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
              />
            </div>
          </div>

          {loadingList ? (
            <LoadingSkeleton rows={4} />
          ) : filteredDocs.length === 0 ? (
            <EmptyState title="No documents found" subtitle="Upload a PDF or image document on the left." />
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredDocs.map((d) => (
                <div key={d._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1d6ef5] flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900 truncate">{d.title?.en}</div>
                      <div className="text-xs text-slate-500 capitalize truncate">
                        {d.category} • {d.fileUrl?.split('/').pop()}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <StatusBadge status={d.status} />
                    {d.fileUrl && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              url: d.fileUrl,
                              name: d.title?.en || d.fileUrl.split('/').pop() || 'document.pdf',
                            })
                          }
                          title="View document"
                          className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <a
                          href={getAttachmentUrl(d.fileUrl, d.title?.en || 'document.pdf', false)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open document"
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </>
                    )}
                    {canManage && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(d._id);
                            setShowErrors(false);
                            setForm({
                              title: d.title || { km: '', en: '' },
                              description: d.description || { km: '', en: '' },
                              category: d.category || 'academic',
                              fileUrl: d.fileUrl || '',
                              status: d.status || 'published',
                            });
                          }}
                          className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-500 hover:text-[#1d6ef5] transition cursor-pointer"
                        >
                          <SquarePen className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(d)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500 transition cursor-pointer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Document"
        message={`Delete "${deleteTarget?.title?.en}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/website/documents/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('Document deleted');
          setDeleteTarget(null);
          load();
        }}
      />

      <FilePreviewModal file={previewDoc} onClose={() => setPreviewDoc(null)} />
    </AdminShell>
  );
}
