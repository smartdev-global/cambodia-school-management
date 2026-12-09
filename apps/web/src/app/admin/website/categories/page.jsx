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
  name: { km: '', en: '' },
  slug: '',
  description: { km: '', en: '' },
  parentId: '',
  imageUrl: '',
  order: 0,
  isActive: true,
};

export default function CategoryManagementPage() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    const res = await adminFetch('/admin/website/categories?limit=100');
    setItems(res.data || []);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.name?.en?.trim() || !form.name?.km?.trim()) {
      toast.error('Please fill in all required category fields');
      return;
    }
    try {
      const payload = { ...form, parentId: form.parentId || null };
      if (editingId) {
        await adminFetch(`/admin/website/categories/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success('Category updated');
      } else {
        await adminFetch('/admin/website/categories', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Category created');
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
    <AdminShell title="Category Management" subtitle="Organize news & articles into parent and subcategories">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit">
          <h2 className="text-sm font-bold text-slate-900">{editingId ? 'Edit Category' : 'Add Category'}</h2>
          <BilingualInput label="Category Name" required showError={showErrors} value={form.name} onChange={(name) => setForm({ ...form, name })} />
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Slug</label>
            <input
              type="text"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="auto-generated"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Parent Category</label>
            <select
              value={form.parentId}
              onChange={(e) => setForm({ ...form, parentId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">None (Top Level)</option>
              {items.filter((c) => c._id !== editingId).map((c) => (
                <option key={c._id} value={c._id}>{c.name?.en}</option>
              ))}
            </select>
          </div>
          <ImageUploadField
            label="Category Image"
            folder="categories"
            value={form.imageUrl}
            onChange={(imageUrl) => setForm({ ...form, imageUrl })}
          />
          <BilingualInput label="Description" multiline value={form.description} onChange={(description) => setForm({ ...form, description })} />
          <label className="inline-flex items-center gap-2 text-xs">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Active
          </label>
          <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f2942] text-white text-sm font-semibold">
            <Plus className="w-4 h-4" /> {editingId ? 'Update' : 'Create Category'}
          </button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="divide-y divide-slate-100">
            {items.map((c) => (
              <div key={c._id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {c.name?.en} <span className="font-khmer text-xs text-slate-500">({c.name?.km})</span>
                  </div>
                  <div className="text-xs text-slate-500">/{c.slug} {c.parentId?.name?.en ? `• Subcategory of ${c.parentId.name.en}` : ''}</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={c.isActive ? 'active' : 'draft'} />
                  <button
                    onClick={() => {
                      setEditingId(c._id);
                      setForm({
                        name: c.name || { km: '', en: '' },
                        slug: c.slug,
                        description: c.description || { km: '', en: '' },
                        parentId: c.parentId?._id || '',
                        order: c.order || 0,
                        isActive: c.isActive !== false,
                      });
                    }}
                    className="p-1.5 rounded hover:bg-slate-100"
                  >
                    <SquarePen className="w-4 h-4 text-slate-500" />
                  </button>
                  <button onClick={() => setDeleteTarget(c)} className="p-1.5 rounded hover:bg-rose-50">
                    <Trash2 className="w-4 h-4 text-rose-600" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Delete "${deleteTarget?.name?.en}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/website/categories/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('Category deleted');
          setDeleteTarget(null);
          load();
        }}
      />
    </AdminShell>
  );
}
