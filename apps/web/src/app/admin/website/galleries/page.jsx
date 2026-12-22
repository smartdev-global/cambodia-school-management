'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, Image as ImageIcon, Video, SquarePen, Save, X } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal, EmptyState, LoadingSkeleton, ErrorBanner } from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const INITIAL = { title: { km: '', en: '' }, type: 'photo', coverImage: '', status: 'published' };
const INITIAL_ITEM = { mediaUrl: '', videoEmbedUrl: '', caption: { km: '', en: '' } };

export default function GalleryManagementPage() {
  const { toast } = useToast();
  const [galleries, setGalleries] = useState([]);
  const [selected, setSelected] = useState(null);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [itemForm, setItemForm] = useState(INITIAL_ITEM);
  const [editingItemId, setEditingItemId] = useState(null);
  const [itemShowErrors, setItemShowErrors] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const res = await adminFetch('/admin/website/galleries?limit=50');
      setGalleries(res.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load gallery albums');
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => { load(); }, []);

  const loadItems = async (gal) => {
    setSelected(gal);
    setEditingItemId(null);
    setItemForm(INITIAL_ITEM);
    setItemShowErrors(false);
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

  const handleItemSubmit = async (e) => {
    e.preventDefault();
    setItemShowErrors(true);
    if (selected.type === 'photo' && !itemForm.mediaUrl?.trim()) {
      toast.error('Please upload or select a photo');
      return;
    }
    if (selected.type === 'video' && !itemForm.videoEmbedUrl?.trim()) {
      toast.error('Please enter a video embed URL');
      return;
    }
    try {
      if (editingItemId) {
        await adminFetch(`/admin/website/galleries/${selected._id}/items/${editingItemId}`, {
          method: 'PUT',
          body: JSON.stringify(itemForm),
        });
        toast.success('Gallery item updated');
      } else {
        await adminFetch(`/admin/website/galleries/${selected._id}/items`, {
          method: 'POST',
          body: JSON.stringify(itemForm),
        });
        toast.success('Item added to album');
      }
      setItemForm(INITIAL_ITEM);
      setEditingItemId(null);
      setItemShowErrors(false);
      loadItems(selected);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const startEditItem = (it) => {
    setEditingItemId(it._id);
    setItemShowErrors(false);
    setItemForm({
      mediaUrl: it.mediaUrl || '',
      videoEmbedUrl: it.videoEmbedUrl || '',
      caption: {
        km: it.caption?.km || '',
        en: it.caption?.en || '',
      },
    });
  };

  const cancelEditItem = () => {
    setEditingItemId(null);
    setItemForm(INITIAL_ITEM);
    setItemShowErrors(false);
  };

  return (
    <AdminShell title="Gallery Management" subtitle="Create, edit, delete Photo & Video albums and manage items">
      <ErrorBanner message={errorMsg} onRetry={load} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">{editingId ? 'Edit Gallery Album' : 'New Gallery Album'}</h2>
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
          <BilingualInput label="Album Title" required showError={showErrors} value={form.title} onChange={(title) => setForm({ ...form, title })} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                <option value="photo">Photo Album</option>
                <option value="video">Video Album</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
          <ImageUploadField
            label={form.type === 'video' ? 'Cover Image or Video' : 'Cover Image'}
            accept={form.type === 'video' ? 'image/*,video/mp4,video/webm,video/quicktime,video/ogg' : 'image/*'}
            folder="galleries"
            value={form.coverImage}
            onChange={(coverImage) => setForm({ ...form, coverImage })}
          />
          <div className="flex gap-2 pt-1">
            <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition cursor-pointer shadow-sm">
              {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editingId ? 'Save Changes' : 'Create Album'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900">Albums ({galleries.length})</h2>
              <span className="text-[11px] text-slate-400">Select an album to add or edit items</span>
            </div>
            {loadingList ? (
              <LoadingSkeleton rows={4} />
            ) : galleries.length === 0 ? (
              <EmptyState title="No gallery albums yet" subtitle="Create a photo or video album on the left." />
            ) : (
              <div className="divide-y divide-slate-100">
                {galleries.map((g) => {
                  const isActive = selected?._id === g._id;
                  return (
                    <div
                      key={g._id}
                      className={`py-3 px-3 -mx-3 rounded-xl flex items-center justify-between gap-3 transition ${
                        isActive ? 'bg-blue-50/70 ring-1 ring-[#1d6ef5]/30' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                          {g.coverImage && /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(g.coverImage) ? (
                            <video src={resolveMediaUrl(g.coverImage)} className="w-full h-full object-cover" />
                          ) : g.coverImage ? (
                            <img src={resolveMediaUrl(g.coverImage)} alt="" className="w-full h-full object-cover" />
                          ) : g.type === 'video' ? (
                            <Video className="w-5 h-5 text-slate-400" />
                          ) : (
                            <ImageIcon className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-slate-900 truncate">{g.title?.en}</div>
                          <div className="text-xs text-slate-500 flex items-center gap-2">
                            <span className="capitalize">{g.type} Gallery</span>
                            {g.title?.km && <span className="text-slate-400 truncate">• {g.title.km}</span>}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <StatusBadge status={g.status} />
                        <button
                          type="button"
                          onClick={() => loadItems(g)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                            isActive
                              ? 'bg-[#1d6ef5] text-white shadow-sm'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          Manage Items
                        </button>
                        <button
                          type="button"
                          title="Edit album"
                          onClick={() => {
                            setEditingId(g._id);
                            setShowErrors(false);
                            setForm({
                              title: g.title || { km: '', en: '' },
                              type: g.type || 'photo',
                              coverImage: g.coverImage || '',
                              status: g.status || 'published',
                            });
                          }}
                          className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-600 hover:text-[#1d6ef5] transition cursor-pointer"
                        >
                          <SquarePen className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="Delete album"
                          onClick={() => setDeleteTarget(g)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {selected && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0a2558] to-[#1d6ef5] text-white flex items-center justify-center shrink-0">
                    {selected.type === 'video' ? <Video className="w-5 h-5" /> : <ImageIcon className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Items in: {selected.title?.en}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {items.length} {items.length === 1 ? 'item' : 'items'} • {selected.type === 'video' ? 'Video Embeds' : 'Photos'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleItemSubmit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold transition cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" /> {editingItemId ? 'Save Changes' : 'Save Item'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSelected(null); cancelEditItem(); }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Close
                  </button>
                </div>
              </div>

              <form
                noValidate
                onSubmit={handleItemSubmit}
                className={`rounded-xl border p-4 space-y-4 transition ${
                  editingItemId ? 'bg-blue-50/50 border-[#1d6ef5]/40' : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {editingItemId ? 'Edit Item' : 'Add New Item'}
                  </span>
                  {editingItemId && (
                    <button
                      type="button"
                      onClick={cancelEditItem}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  {selected.type === 'photo' ? (
                    <ImageUploadField
                      label="Photo"
                      required
                      showError={itemShowErrors && !itemForm.mediaUrl?.trim()}
                      folder="galleries"
                      value={itemForm.mediaUrl}
                      onChange={(mediaUrl) => setItemForm({ ...itemForm, mediaUrl })}
                    />
                  ) : (
                    <div className="space-y-3">
                      <ImageUploadField
                        label="Upload Video File (MP4, WEBM, MOV)"
                        required={!itemForm.videoEmbedUrl?.trim()}
                        showError={itemShowErrors && !itemForm.videoEmbedUrl?.trim()}
                        accept="video/mp4,video/webm,video/quicktime,video/ogg"
                        folder="galleries"
                        value={itemForm.videoEmbedUrl}
                        onChange={(videoEmbedUrl) => setItemForm({ ...itemForm, videoEmbedUrl })}
                      />
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Or Paste Video Embed URL (YouTube / Vimeo / MP4) <span className="text-rose-500">*</span>
                        </label>
                        <input
                          required
                          type="text"
                          placeholder="https://www.youtube.com/watch?v=..."
                          value={itemForm.videoEmbedUrl}
                          onChange={(e) => setItemForm({ ...itemForm, videoEmbedUrl: e.target.value })}
                          className={`w-full rounded-lg border px-3 py-2 text-sm bg-white ${
                            itemShowErrors && !itemForm.videoEmbedUrl?.trim() ? 'border-rose-500 ring-1 ring-rose-500/20' : 'border-slate-300'
                          }`}
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    <BilingualInput
                      label="Caption"
                      value={itemForm.caption}
                      onChange={(caption) => setItemForm({ ...itemForm, caption })}
                    />
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold shadow-sm transition cursor-pointer"
                      >
                        {editingItemId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        {editingItemId ? 'Save Item Changes' : 'Add Item'}
                      </button>
                      {editingItemId && (
                        <button
                          type="button"
                          onClick={cancelEditItem}
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </form>

              {items.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                  No items in this album yet. Upload one above.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map((it) => {
                    const isEditing = editingItemId === it._id;
                    return (
                      <div
                        key={it._id}
                        className={`group rounded-xl overflow-hidden border bg-white shadow-sm hover:shadow-md transition flex flex-col ${
                          isEditing ? 'border-[#1d6ef5] ring-2 ring-[#1d6ef5]/25' : 'border-slate-200'
                        }`}
                      >
                        <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                          {it.mediaUrl ? (
                            <img src={resolveMediaUrl(it.mediaUrl)} alt={it.caption?.en || ''} className="w-full h-full object-cover" />
                          ) : it.videoEmbedUrl && /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(it.videoEmbedUrl) ? (
                            <video src={resolveMediaUrl(it.videoEmbedUrl)} controls className="w-full h-full object-cover bg-black" />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-3 text-center">
                              <Video className="w-6 h-6 mb-1" />
                              <span className="text-[11px] truncate max-w-full">{it.videoEmbedUrl || 'Video'}</span>
                            </div>
                          )}
                        </div>
                        <div className="p-3 flex items-center justify-between gap-2 border-t border-slate-100">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate">
                              {it.caption?.en || it.caption?.km || 'Untitled item'}
                            </p>
                            {it.caption?.km && it.caption?.en && (
                              <p className="text-[11px] text-slate-400 truncate">{it.caption.km}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title="Edit item"
                              onClick={() => startEditItem(it)}
                              className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-600 hover:text-[#1d6ef5] transition cursor-pointer"
                            >
                              <SquarePen className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Delete item"
                              onClick={async () => {
                                await adminFetch(`/admin/website/galleries/${selected._id}/items/${it._id}`, { method: 'DELETE' });
                                toast.success('Item removed');
                                if (editingItemId === it._id) cancelEditItem();
                                loadItems(selected);
                              }}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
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
