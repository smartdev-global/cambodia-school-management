'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Copy, Trash2, FileText, ExternalLink, SquarePen, X, Search, Video, Play } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { EmptyState, LoadingSkeleton, ErrorBanner, PaginationBar } from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { FilePreviewModal } from '@/components/shared/FilePreviewModal';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export default function MediaLibraryPage() {
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [files, setFiles] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [folderFilter, setFolderFilter] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [playingVideo, setPlayingVideo] = useState(null);
  const [editName, setEditName] = useState('');
  const [editFile, setEditFile] = useState(null);
  const [editError, setEditError] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const res = await adminFetch(`/admin/website/media?limit=24&page=${page}`);
      setFiles(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load media');
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => { load(); }, [page]);

  const folders = useMemo(() => Array.from(new Set(files.map((f) => f.folder).filter(Boolean))), [files]);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((m) => {
      const isPdf = m.mimeType === 'application/pdf' || m.url?.toLowerCase().endsWith('.pdf');
      const isVideo = m.mimeType?.startsWith('video/') || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(m.url || '');
      const isImage = m.mimeType?.startsWith('image/');
      if (typeFilter === 'image' && !isImage) return false;
      if (typeFilter === 'pdf' && !isPdf) return false;
      if (typeFilter === 'video' && !isVideo) return false;
      if (folderFilter !== 'all' && m.folder !== folderFilter) return false;
      if (!q) return true;
      return [m.originalName, m.folder, m.url].filter(Boolean).some((v) => v.toLowerCase().includes(q));
    });
  }, [files, search, typeFilter, folderFilter]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'general');
      await adminFetch('/admin/website/media/upload', { method: 'POST', body: fd });
      toast.success('File uploaded');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const openEdit = (m) => {
    setEditingItem(m);
    setEditName(m.originalName || '');
    setEditFile(null);
    setEditError(false);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setEditError(true);
    if (!editName.trim()) {
      toast.error('File name is required');
      return;
    }
    setSavingEdit(true);
    try {
      if (editFile) {
        const fd = new FormData();
        fd.append('file', editFile);
        fd.append('originalName', editName.trim());
        await adminFetch(`/admin/website/media/${editingItem._id}`, { method: 'PUT', body: fd });
      } else {
        await adminFetch(`/admin/website/media/${editingItem._id}`, {
          method: 'PUT',
          body: JSON.stringify({ originalName: editName.trim() }),
        });
      }
      toast.success('Media updated');
      setEditingItem(null);
      setEditError(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <AdminShell
      title="Media Library"
      subtitle="Upload, rename, replace, and manage images & PDFs for pages, banners, and articles"
      actions={
        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5] text-white text-xs font-bold shadow-sm hover:opacity-95 transition">
          <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload File'}
          <input type="file" className="hidden" onChange={handleUpload} />
        </label>
      }
    >
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${files.length})` },
            { id: 'image', label: 'Images' },
            { id: 'pdf', label: 'PDFs' },
            { id: 'video', label: 'Videos' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTypeFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                typeFilter === t.id ? 'bg-[#0a2558] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
          {folders.length > 0 && (
            <select
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
              className="ml-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white"
            >
              <option value="all">All Folders</option>
              {folders.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          )}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filename or folder..."
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
          />
        </div>
      </div>

      {loadingList ? (
        <LoadingSkeleton rows={4} />
      ) : filteredFiles.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
          <EmptyState title="No media files found" subtitle="Upload a file above or adjust your search and filters." />
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filteredFiles.map((m) => {
            const isPdf = m.mimeType === 'application/pdf' || m.url?.toLowerCase().endsWith('.pdf');
            const isVideo =
              m.mimeType?.startsWith('video/') || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(m.url || '');
            return (
              <div key={m._id} className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col shadow-xs hover:shadow-md transition">
                {m.mimeType?.startsWith('image/') ? (
                  <img src={resolveMediaUrl(m.url)} alt={m.originalName} loading="lazy" decoding="async" className="w-full h-36 object-cover bg-slate-100" />
                ) : isVideo ? (
                  <button
                    type="button"
                    onClick={() => setPlayingVideo(m)}
                    className="w-full h-36 bg-gradient-to-br from-[#0a2558] via-[#154296] to-[#1d6ef5] flex flex-col items-center justify-center gap-2 text-white hover:brightness-110 transition group cursor-pointer relative"
                  >
                    <div className="w-12 h-12 rounded-full bg-white/15 backdrop-blur-sm border border-white/30 flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                      <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-extrabold uppercase tracking-wider">
                      <Video className="w-3 h-3" /> Play Video
                    </span>
                  </button>
                ) : isPdf ? (
                  <button
                    type="button"
                    onClick={() => setPreviewFile({ url: m.url, name: m.originalName || 'document.pdf', mimeType: m.mimeType })}
                    className="w-full h-36 bg-gradient-to-br from-rose-50 to-red-100/60 flex flex-col items-center justify-center gap-1.5 text-rose-600 hover:from-rose-100 hover:to-red-100 transition group cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-rose-200 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <FileText className="w-6 h-6 text-rose-600" />
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                      PDF <ExternalLink className="w-2.5 h-2.5" />
                    </span>
                  </button>
                ) : (
                  <div className="w-full h-36 bg-slate-100 flex flex-col items-center justify-center gap-1 text-xs font-semibold text-slate-500">
                    <FileText className="w-6 h-6 text-slate-400" />
                    <span>{m.mimeType}</span>
                  </div>
                )}
                <div className="p-3 text-xs space-y-2">
                  <div className="font-semibold text-slate-800 truncate" title={m.originalName}>{m.originalName}</div>
                  <div className="flex justify-between items-center gap-1">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(resolveMediaUrl(m.url));
                        toast.success('URL copied');
                      }}
                      className="inline-flex items-center gap-1 text-[#1d6ef5] font-semibold hover:underline"
                    >
                      <Copy className="w-3 h-3" /> Copy URL
                    </button>
                    {hasPermission('website.media.manage') && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openEdit(m)}
                          className="p-1 rounded hover:bg-slate-100 text-slate-600"
                          title="Edit name / replace file"
                        >
                          <SquarePen className="w-4 h-4 text-slate-500" />
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              await adminFetch(`/admin/website/media/${m._id}`, { method: 'DELETE' });
                              toast.success('Media deleted');
                              load();
                            } catch (err) {
                              toast.error(err.message);
                            }
                          }}
                          className="p-1 rounded hover:bg-rose-50 text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <ErrorBanner message={errorMsg} onRetry={load} />
      <PaginationBar meta={meta} onPageChange={setPage} />
      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />

      {/* VIDEO PLAYER MODAL */}
      <AnimatePresence>
        {playingVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
            onClick={() => setPlayingVideo(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-900 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-white/15"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 text-white">
                <div className="flex items-center gap-2 min-w-0">
                  <Video className="w-4 h-4 text-[#facc15] shrink-0" />
                  <span className="text-xs sm:text-sm font-bold truncate">{playingVideo.originalName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPlayingVideo(null)}
                  className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-black">
                <video
                  src={resolveMediaUrl(playingVideo.url)}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[75vh] mx-auto"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EDIT MEDIA MODAL */}
      <AnimatePresence>
        {editingItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
            onClick={() => setEditingItem(null)}
          >
            <motion.form
              noValidate
              onSubmit={saveEdit}
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-[#0a2558]">Edit File / Image</h3>
                <button type="button" onClick={() => setEditingItem(null)} className="text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {editingItem.mimeType?.startsWith('image/') && !editFile ? (
                <img
                  src={resolveMediaUrl(editingItem.url)}
                  alt={editingItem.originalName}
                  className="w-full h-36 object-cover rounded-xl border border-slate-200"
                />
              ) : !editFile && editingItem.mimeType?.startsWith('video/') ? (
                <video
                  src={resolveMediaUrl(editingItem.url)}
                  controls
                  playsInline
                  className="w-full h-40 rounded-xl border border-slate-200 bg-black"
                />
              ) : !editFile && editingItem.mimeType === 'application/pdf' ? (
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-rose-50/70 border border-rose-200/80">
                  <div className="w-10 h-10 rounded-xl bg-white border border-rose-200 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-rose-600" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-rose-700">PDF Document</div>
                    <div className="text-[11px] text-slate-600 truncate">{editingItem.originalName}</div>
                  </div>
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  File Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                    editError && !editName.trim() ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
                  }`}
                />
                {editError && !editName.trim() && (
                  <p className="text-[11px] text-rose-600 mt-1">File name is required</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Replace File / Image (Optional)
                </label>
                <label
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0] || null;
                    if (f) {
                      setEditFile(f);
                      if (!editName.trim()) setEditName(f.name);
                    }
                  }}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#1d6ef5] hover:bg-blue-50/30 bg-slate-50/60 px-4 py-5 text-center cursor-pointer transition"
                >
                  <div className="w-9 h-9 rounded-full bg-blue-50 text-[#1d6ef5] flex items-center justify-center">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="text-xs font-semibold text-slate-700">
                    Click to choose or drag &amp; drop a file
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Supports PNG, JPG, WEBP, GIF, PDF
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setEditFile(f);
                      if (f && !editName.trim()) setEditName(f.name);
                    }}
                  />
                </label>
                {editFile && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
                    <span className="truncate font-semibold">Selected: {editFile.name}</span>
                    <button
                      type="button"
                      onClick={() => setEditFile(null)}
                      className="p-0.5 rounded hover:bg-emerald-100 text-emerald-700 shrink-0"
                      title="Clear selected file"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold disabled:opacity-60 transition"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminShell>
  );
}
