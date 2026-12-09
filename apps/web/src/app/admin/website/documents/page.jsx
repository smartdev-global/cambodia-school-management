'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, SquarePen } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const INITIAL = {
  title: { km: '', en: '' },
  description: { km: '', en: '' },
  category: 'academic',
  fileUrl: '',
  status: 'published',
};

export default function DocumentManagementPage() {
  const { toast } = useToast();
  const [docs, setDocs] = useState([]);
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    const res = await adminFetch('/admin/website/documents?limit=50');
    setDocs(res.data || []);
  };
  useEffect(() => { load().catch(() => {}); }, []);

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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Document' : 'Add Document'}</h2>
          <BilingualInput label="Document Title" required showError={showErrors} value={form.title} onChange={(title) => setForm({ ...form, title })} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="academic">Academic</option>
                <option value="admissions">Admissions</option>
                <option value="policy">Policy</option>
                <option value="calendar">Calendar</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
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
          <div className="flex gap-2">
            <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Publish Document'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 divide-y divide-slate-100">
          {docs.map((d) => (
            <div key={d._id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-sm">{d.title?.en}</div>
                <div className="text-xs text-slate-500 capitalize">{d.category} • {d.fileUrl}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <StatusBadge status={d.status} />
                <button
                  onClick={() => {
                    setEditingId(d._id);
                    setForm({
                      title: d.title || { km: '', en: '' },
                      description: d.description || { km: '', en: '' },
                      category: d.category || 'academic',
                      fileUrl: d.fileUrl || '',
                      status: d.status || 'published',
                    });
                  }}
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                >
                  <SquarePen className="w-4 h-4 text-slate-500" />
                </button>
                <button onClick={() => setDeleteTarget(d)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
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
    </AdminShell>
  );
}
