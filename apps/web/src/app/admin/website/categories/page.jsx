'use client';

import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, SquarePen, Search, Save, FolderTree } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal, EmptyState, LoadingSkeleton, ErrorBanner } from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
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
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const canManage = hasPermission('website.category.manage');
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const res = await adminFetch('/admin/website/categories?limit=100');
      setItems(res.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load categories');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((c) =>
      [c.name?.en, c.name?.km, c.slug, c.parentId?.name?.en]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [items, search]);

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
      <ErrorBanner message={errorMsg} onRetry={load} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {canManage && (
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">{editingId ? 'Edit Category' : 'Add Category'}</h2>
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
          <BilingualInput label="Category Name" required showError={showErrors} value={form.name} onChange={(name) => setForm({ ...form, name })} />
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Slug</label>
            <input
              type="text"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="auto-generated"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Parent Category</label>
            <select
              value={form.parentId}
              onChange={(e) => setForm({ ...form, parentId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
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
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" className="accent-[#1d6ef5]" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Active
          </label>
          <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition cursor-pointer shadow-sm">
            {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {editingId ? 'Save Changes' : 'Create Category'}
          </button>
        </form>
        )}

        <div className={`${canManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="text-sm font-bold text-slate-900">Categories ({filteredItems.length})</div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search category or slug..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
              />
            </div>
          </div>

          {loadingList ? (
            <LoadingSkeleton rows={4} />
          ) : filteredItems.length === 0 ? (
            <EmptyState title="No categories found" subtitle="Create a category on the left or adjust your search." />
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredItems.map((c) => (
                <div key={c._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {c.imageUrl ? (
                        <img src={resolveMediaUrl(c.imageUrl)} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <FolderTree className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {c.name?.en} <span className="font-khmer text-xs text-slate-500">({c.name?.km})</span>
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        /{c.slug} {c.parentId?.name?.en ? `• Subcategory of ${c.parentId.name.en}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <StatusBadge status={c.isActive ? 'active' : 'draft'} />
                    {canManage && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(c._id);
                            setShowErrors(false);
                            setForm({
                              name: c.name || { km: '', en: '' },
                              slug: c.slug,
                              description: c.description || { km: '', en: '' },
                              parentId: c.parentId?._id || '',
                              imageUrl: c.imageUrl || '',
                              order: c.order || 0,
                              isActive: c.isActive !== false,
                            });
                          }}
                          className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-500 hover:text-[#1d6ef5] transition cursor-pointer"
                        >
                          <SquarePen className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(c)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500 transition cursor-pointer">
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
