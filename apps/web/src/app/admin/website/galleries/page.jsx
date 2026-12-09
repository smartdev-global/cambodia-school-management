'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, Image as ImageIcon, SquarePen } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal } from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const INITIAL = { title: { km: '', en: '' }, type: 'photo', coverImage: '', status: 'published' };

export default function GalleryManagementPage() {
  const { toast } = useToast();
  const [galleries, setGalleries] = useState([]);
  const [selected, setSelected] = useState(null);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [itemForm, setItemForm] = useState({ mediaUrl: '', videoEmbedUrl: '', caption: { km: '', en: '' } });

  const load = async () => {
    const res = await adminFetch('/admin/website/galleries?limit=50');
    setGalleries(res.data || []);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const loadItems = async (gal) => {
    setSelected(gal);
    const res = await adminFetch(`/admin/website/galleries/${gal._id}/items`);
    setItems(res.data || []);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.title?.en?.trim() || !form.title?.km?.trim()) {
      toast.error('Please fill in the required album title');
      return;
    }
    try {
      if (editingId) {
        await adminFetch(`/admin/website/galleries/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        toast.success('Gallery album updated');
      } else {
        await adminFetch('/admin/website/galleries', { method: 'POST', body: JSON.stringify(form) });
        toast.success('Gallery album created');
      }
      setForm(INITIAL);
      setEditingId(null);
      setShowErrors(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const addItem = async (e) => {
    e.preventDefault();
    await adminFetch(`/admin/website/galleries/${selected._id}/items`, { method: 'POST', body: JSON.stringify(itemForm) });
    toast.success('Item added to album');
    setItemForm({ mediaUrl: '', videoEmbedUrl: '', caption: { km: '', en: '' } });
    loadItems(selected);
  };

  return (
    <AdminShell title="Gallery Management" subtitle="Create, edit, delete Photo & Video albums and manage items">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Gallery Album' : 'New Gallery Album'}</h2>
          <BilingualInput label="Album Title" required showError={showErrors} value={form.title} onChange={(title) => setForm({ ...form, title })} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="photo">Photo Album</option>
                <option value="video">Video Album</option>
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
            label="Cover Image"
            folder="galleries"
            value={form.coverImage}
            onChange={(coverImage) => setForm({ ...form, coverImage })}
          />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Create Album'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 divide-y divide-slate-100">
            {galleries.map((g) => (
              <div key={g._id} className="py-3 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm">{g.title?.en}</div>
                  <div className="text-xs text-slate-500 capitalize">{g.type} Gallery</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={g.status} />
                  <button onClick={() => loadItems(g)} className="px-3 py-1 rounded-lg bg-slate-100 text-xs font-semibold hover:bg-slate-200">
                    Manage Items
                  </button>
                  <button
                    onClick={() => {
                      setEditingId(g._id);
                      setForm({
                        title: g.title || { km: '', en: '' },
                        type: g.type || 'photo',
                        coverImage: g.coverImage || '',
                        status: g.status || 'published',
                      });
                    }}
                    className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                  >
                    <SquarePen className="w-4 h-4 text-slate-500" />
                  </button>
                  <button onClick={() => setDeleteTarget(g)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {selected && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <ImageIcon className="w-4 h-4" /> Items in: {selected.title?.en}
              </h3>
              <form onSubmit={addItem} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                {selected.type === 'photo' ? (
                  <div className="md:col-span-2">
                    <ImageUploadField
                      label="Photo"
                      required
                      folder="galleries"
                      value={itemForm.mediaUrl}
                      onChange={(mediaUrl) => setItemForm({ ...itemForm, mediaUrl })}
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Video Embed URL</label>
                    <input required type="text" value={itemForm.videoEmbedUrl} onChange={(e) => setItemForm({ ...itemForm, videoEmbedUrl: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold mb-1">Caption (EN)</label>
                  <input type="text" value={itemForm.caption.en} onChange={(e) => setItemForm({ ...itemForm, caption: { ...itemForm.caption, en: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f2942] text-white text-sm font-semibold">Add Item</button>
              </form>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {items.map((it) => (
                  <div key={it._id} className="border border-slate-200 rounded-lg p-2 text-xs">
                    {it.mediaUrl && <img src={resolveMediaUrl(it.mediaUrl)} alt="" className="w-full h-24 object-cover rounded mb-1.5" />}
                    <div className="flex justify-between items-center">
                      <span className="truncate">{it.caption?.en || 'Item'}</span>
                      <button
                        onClick={async () => {
                          await adminFetch(`/admin/website/galleries/${selected._id}/items/${it._id}`, { method: 'DELETE' });
                          loadItems(selected);
                        }}
                        className="text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Gallery"
        message={`Delete "${deleteTarget?.title?.en}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/website/galleries/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('Gallery deleted');
          if (selected?._id === deleteTarget._id) setSelected(null);
          setDeleteTarget(null);
          load();
        }}
      />
    </AdminShell>
  );
}
