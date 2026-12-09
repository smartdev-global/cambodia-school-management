'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, SquarePen } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal } from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const INITIAL = {
  title: { km: '', en: '' },
  subtitle: { km: '', en: '' },
  imageUrl: '',
  ctaLabel: { km: '', en: '' },
  ctaUrl: '/admissions',
  placement: 'hero',
  order: 1,
  status: 'published',
};

export default function BannerManagementPage() {
  const { toast } = useToast();
  const [banners, setBanners] = useState([]);
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    const res = await adminFetch('/admin/website/banners?limit=50');
    setBanners(res.data || []);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.title?.en?.trim() || !form.title?.km?.trim() || !form.imageUrl) {
      toast.error('Please fill in all required banner fields');
      return;
    }
    try {
      if (editingId) {
        await adminFetch(`/admin/website/banners/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        toast.success('Banner updated');
      } else {
        await adminFetch('/admin/website/banners', { method: 'POST', body: JSON.stringify(form) });
        toast.success('Banner created');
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
    <AdminShell title="Banner Management" subtitle="Create, edit, publish, and delete hero and promotional banners">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Banner' : 'Add Banner'}</h2>
          <BilingualInput label="Banner Title" required showError={showErrors} value={form.title} onChange={(title) => setForm({ ...form, title })} />
          <BilingualInput label="Subtitle" value={form.subtitle} onChange={(subtitle) => setForm({ ...form, subtitle })} />
          <ImageUploadField
            label="Banner Image"
            required
            showError={showErrors}
            folder="banners"
            value={form.imageUrl}
            onChange={(imageUrl) => setForm({ ...form, imageUrl })}
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Placement</label>
              <select value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="hero">Hero</option>
                <option value="promo">Promo</option>
                <option value="sidebar">Sidebar</option>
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
          <BilingualInput label="CTA Label" value={form.ctaLabel} onChange={(ctaLabel) => setForm({ ...form, ctaLabel })} />
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">CTA URL</label>
            <input type="text" value={form.ctaUrl} onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f2942] text-white text-sm font-semibold">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Add Banner'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {banners.map((b) => (
            <div key={b._id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              {b.imageUrl && <img src={resolveMediaUrl(b.imageUrl)} alt={b.title?.en} className="w-full h-40 object-cover" />}
              <div className="p-4 flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm">{b.title?.en}</div>
                  <div className="text-xs text-slate-500 mt-1">{b.placement}</div>
                  <div className="mt-2"><StatusBadge status={b.status} /></div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      setEditingId(b._id);
                      setForm({
                        title: b.title || { km: '', en: '' },
                        subtitle: b.subtitle || { km: '', en: '' },
                        imageUrl: b.imageUrl || '',
                        ctaLabel: b.ctaLabel || { km: '', en: '' },
                        ctaUrl: b.ctaUrl || '',
                        placement: b.placement || 'hero',
                        order: b.order || 1,
                        status: b.status || 'published',
                      });
                    }}
                    className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                  >
                    <SquarePen className="w-4 h-4 text-slate-500" />
                  </button>
                  <button onClick={() => setDeleteTarget(b)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Banner"
        message={`Delete "${deleteTarget?.title?.en}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/website/banners/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('Banner deleted');
          setDeleteTarget(null);
          load();
        }}
      />
    </AdminShell>
  );
}
