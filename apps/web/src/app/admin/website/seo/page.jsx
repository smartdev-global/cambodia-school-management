'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, SquarePen } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ConfirmModal } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const INITIAL = {
  routeKey: 'home',
  metaTitle: { km: '', en: '' },
  metaDescription: { km: '', en: '' },
  canonicalUrl: '',
};

export default function SeoManagementPage() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    const res = await adminFetch('/admin/website/seo?limit=50');
    setItems(res.data || []);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const save = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.routeKey.trim()) {
      toast.error('Route key is required');
      return;
    }
    try {
      if (editingId) {
        await adminFetch(`/admin/website/seo/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        toast.success('SEO rule updated');
      } else {
        await adminFetch('/admin/website/seo', { method: 'POST', body: JSON.stringify(form) });
        toast.success('SEO rule saved');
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
    <AdminShell title="SEO Management" subtitle="Create, edit, and delete bilingual meta titles, descriptions & canonical URLs">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={save} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit SEO Rule' : 'Add SEO Rule'}</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Route Key (e.g. home, news, teachers) <span className="text-rose-500">*</span>
            </label>
            <input
              required
              type="text"
              value={form.routeKey}
              onChange={(e) => setForm({ ...form, routeKey: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                showErrors && !form.routeKey.trim() ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
              }`}
            />
          </div>
          <BilingualInput label="Meta Title" value={form.metaTitle} onChange={(metaTitle) => setForm({ ...form, metaTitle })} />
          <BilingualInput label="Meta Description" multiline value={form.metaDescription} onChange={(metaDescription) => setForm({ ...form, metaDescription })} />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Save SEO Rule'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 divide-y divide-slate-100">
          {items.map((s) => (
            <div key={s._id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <div className="font-mono text-xs font-bold text-[#0f2942]">{s.routeKey}</div>
                <div className="text-sm font-semibold">{s.metaTitle?.en}</div>
                <div className="text-xs text-slate-500">{s.metaDescription?.en}</div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => {
                    setEditingId(s._id);
                    setForm({
                      routeKey: s.routeKey || '',
                      metaTitle: s.metaTitle || { km: '', en: '' },
                      metaDescription: s.metaDescription || { km: '', en: '' },
                      canonicalUrl: s.canonicalUrl || '',
                    });
                  }}
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                >
                  <SquarePen className="w-4 h-4 text-slate-500" />
                </button>
                <button onClick={() => setDeleteTarget(s)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete SEO Rule"
        message={`Delete SEO rule for "${deleteTarget?.routeKey}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/website/seo/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('SEO rule deleted');
          setDeleteTarget(null);
          load();
        }}
      />
    </AdminShell>
  );
}
