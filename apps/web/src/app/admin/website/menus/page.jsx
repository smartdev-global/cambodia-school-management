'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Plus, ArrowUp, ArrowDown, Trash2, SquarePen, Eye, EyeOff, GripVertical } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { StatusBadge, ConfirmModal, LoadingSkeleton, ErrorBanner } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const ImageUploadField = dynamic(
  () => import('@/components/admin/ImageUploadField').then((m) => m.ImageUploadField),
  { ssr: false }
);

const INITIAL_FORM = {
  label: { km: '', en: '' },
  location: 'header',
  parentId: '',
  linkType: 'custom',
  targetPageId: '',
  targetCategoryId: '',
  url: '/',
  bannerImage: '',
  openInNewTab: false,
  order: 0,
  isVisible: true,
  status: 'published',
};

export default function MenuManagementPage() {
  const { toast } = useToast();
  const [menus, setMenus] = useState([]);
  const [pages, setPages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [formsList, setFormsList] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [locationFilter, setLocationFilter] = useState('header');
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const [mRes, pRes, cRes, fRes] = await Promise.all([
        adminFetch('/admin/website/menus?limit=100'),
        adminFetch('/admin/website/pages?limit=100'),
        adminFetch('/admin/website/categories?limit=100'),
        adminFetch('/admin/website/forms').catch(() => ({ data: [] })),
      ]);
      setMenus(mRes.data || []);
      setPages(pRes.data || []);
      setCategories(cRes.data || []);
      setFormsList(fRes.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load navigation menus');
      toast.error(err.message);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.label?.en?.trim() || !form.label?.km?.trim()) {
      toast.error('Please fill in the required menu label');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        parentId: form.parentId || null,
        targetPageId: form.linkType === 'internal_page' ? form.targetPageId || null : null,
        targetCategoryId: form.linkType === 'category' ? form.targetCategoryId || null : null,
      };
      if (editingId) {
        await adminFetch(`/admin/website/menus/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast.success('Menu updated & published');
      } else {
        await adminFetch('/admin/website/menus', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast.success('Menu created');
      }
      setForm({ ...INITIAL_FORM, location: locationFilter });
      setEditingId(null);
      setShowErrors(false);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const filtered = menus
    .filter((m) => m.location === locationFilter)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const persistMenuOrder = async (reordered) => {
    try {
      const items = reordered.map((m, idx) => ({ id: m._id, order: idx + 1 }));
      await adminFetch('/admin/website/menus/reorder', {
        method: 'PUT',
        body: JSON.stringify({ items }),
      });
      toast.success('Menu order updated');
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingList(false);
    }
  };

  const moveItem = async (index, dir) => {
    const swapIdx = index + dir;
    if (swapIdx < 0 || swapIdx >= filtered.length) return;
    const copy = [...filtered];
    const [moved] = copy.splice(index, 1);
    copy.splice(swapIdx, 0, moved);
    await persistMenuOrder(copy);
  };

  const handleDropMenu = async (targetId) => {
    setDragOverId(null);
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const fromIdx = filtered.findIndex((m) => m._id === draggedId);
    const toIdx = filtered.findIndex((m) => m._id === targetId);
    setDraggedId(null);
    if (fromIdx === -1 || toIdx === -1) return;
    const copy = [...filtered];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    await persistMenuOrder(copy);
  };

  const togglePublish = async (menu) => {
    try {
      const nextStatus = menu.status === 'published' ? 'draft' : 'published';
      await adminFetch(`/admin/website/menus/${menu._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      toast.success(`Menu ${nextStatus}`);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingList(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminFetch(`/admin/website/menus/${deleteTarget._id}`, { method: 'DELETE' });
      toast.success('Menu deleted');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingList(false);
    }
  };

  return (
    <AdminShell
      title="Menu Management"
      subtitle="Build nested bilingual header & footer navigation menus"
    >
      <ErrorBanner message={errorMsg} onRetry={loadData} />
      {/* Live Published Navigation Preview */}
      <div className="mb-6 bg-white rounded-xl border border-slate-200 p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
          Live {locationFilter} Navigation Preview (Published & Visible)
        </div>
        <div className="flex flex-wrap items-center gap-2 bg-[#0a2558] text-white px-4 py-2.5 rounded-xl text-xs font-semibold">
          {filtered
            .filter((m) => m.status === 'published' && m.isVisible !== false && !m.parentId)
            .map((m) => (
              <span key={m._id} className="px-2.5 py-1 rounded-lg bg-white/10">
                {m.label?.en}
              </span>
            ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          noValidate
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit"
        >
          <h2 className="text-sm font-bold text-slate-900">
            {editingId ? 'Edit Menu Item' : 'Add Menu Item'}
          </h2>
          <BilingualInput
            label="Menu Label"
            required
            showError={showErrors}
            value={form.label}
            onChange={(label) => setForm({ ...form, label })}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
              <select
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="header">Header</option>
                <option value="footer">Footer — Quick Links</option>
                <option value="footer_explore">Footer — Explore School</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Parent Menu</label>
              <select
                value={form.parentId}
                onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">None (Top Level)</option>
                {menus
                  .filter((m) => m.location === form.location && !m.parentId && m._id !== editingId)
                  .map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.label?.en}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Link Type</label>
            <select
              value={form.linkType}
              onChange={(e) => setForm({ ...form, linkType: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="custom">Custom Path</option>
              <option value="internal_page">Internal CMS Page</option>
              <option value="category">News/Content Category</option>
              <option value="external">External URL</option>
            </select>
          </div>

          {form.linkType === 'internal_page' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Page</label>
              <select
                value={form.targetPageId}
                onChange={(e) => setForm({ ...form, targetPageId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">-- Choose Page --</option>
                {pages.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title?.en} (/{p.slug})
                  </option>
                ))}
              </select>
            </div>
          ) : form.linkType === 'category' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Category</label>
              <select
                value={form.targetCategoryId}
                onChange={(e) => setForm({ ...form, targetCategoryId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">-- Choose Category --</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name?.en}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">URL</label>
                <input
                  type="text"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  placeholder="/about or /forms/contact or https://..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {form.linkType === 'custom' && formsList.length > 0 && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Quick Pick Dynamic Form (Optional)
                  </label>
                  <select
                    value={form.url?.startsWith('/forms/') ? form.url.replace('/forms/', '') : ''}
                    onChange={(e) => {
                      if (e.target.value) setForm({ ...form, url: `/forms/${e.target.value}` });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                  >
                    <option value="">-- Or choose a Dynamic Form --</option>
                    {formsList.map((fm) => (
                      <option key={fm._id} value={fm.slug}>
                        {fm.title?.en || fm.slug} (/forms/{fm.slug})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <ImageUploadField
              label="Banner Background Image (Optional)"
              folder="banners"
              value={form.bannerImage || ''}
              onChange={(bannerImage) => setForm({ ...form, bannerImage })}
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.openInNewTab}
                onChange={(e) => setForm({ ...form, openInNewTab: e.target.checked })}
              />
              Open in new tab
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isVisible}
                onChange={(e) => setForm({ ...form, isVisible: e.target.checked })}
              />
              Visible
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f2942] text-white text-sm font-semibold hover:bg-[#1a3d5c]"
            >
              <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Create Menu'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(INITIAL_FORM);
                }}
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-2">
              {['header', 'footer', 'footer_explore'].map((loc) => (
                <button
                  key={loc}
                  onClick={() => setLocationFilter(loc)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                    locationFilter === loc
                      ? 'bg-[#0f2942] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {loc === 'footer_explore' ? 'Explore Footer' : `${loc} Menus`}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500">{filtered.length} items</span>
          </div>

          {loadingList ? (
            <LoadingSkeleton rows={5} />
          ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item, idx) => (
              <div
                key={item._id}
                draggable
                onDragStart={() => setDraggedId(item._id)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverId !== item._id) setDragOverId(item._id);
                }}
                onDragLeave={() => {
                  if (dragOverId === item._id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropMenu(item._id);
                }}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                className={`py-3 px-2 -mx-2 rounded-lg flex items-center justify-between gap-3 transition ${
                  draggedId === item._id
                    ? 'opacity-45 bg-blue-50/40'
                    : dragOverId === item._id
                      ? 'bg-blue-50/70 ring-2 ring-inset ring-[#1d6ef5]/50'
                      : 'hover:bg-slate-50/70'
                }`}
              >
                <div className={`flex items-center gap-2.5 ${item.parentId ? 'pl-6 border-l-2 border-slate-200' : ''}`}>
                  <GripVertical className="w-4 h-4 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {item.label?.en}{' '}
                      <span className="font-khmer text-xs text-slate-500 ml-1">({item.label?.km})</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {item.linkType} • {item.targetPageId?.slug ? `/${item.targetPageId.slug}` : item.url}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <StatusBadge status={item.status} />
                  <button onClick={() => moveItem(idx, -1)} className="p-1.5 rounded hover:bg-slate-100" title="Move Up">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => moveItem(idx, 1)} className="p-1.5 rounded hover:bg-slate-100" title="Move Down">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => togglePublish(item)} className="p-1.5 rounded hover:bg-slate-100" title="Publish/Unpublish">
                    {item.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => {
                      setEditingId(item._id);
                      setForm({
                        label: item.label || { km: '', en: '' },
                        location: item.location,
                        parentId: item.parentId || '',
                        linkType: item.linkType,
                        targetPageId: item.targetPageId?._id || '',
                        targetCategoryId: item.targetCategoryId?._id || '',
                        url: item.url || '/',
                        bannerImage: item.bannerImage || '',
                        openInNewTab: Boolean(item.openInNewTab),
                        order: item.order || 0,
                        isVisible: item.isVisible !== false,
                        status: item.status || 'published',
                      });
                    }}
                    className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                  >
                    <SquarePen className="w-4 h-4 text-slate-500" />
                  </button>
                  <button onClick={() => setDeleteTarget(item)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Menu Item"
        message={`Are you sure you want to delete "${deleteTarget?.label?.en}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </AdminShell>
  );
}
