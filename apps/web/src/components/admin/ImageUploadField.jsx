'use client';

import { useState } from 'react';
import { Upload, FolderOpen, X, FileText, Image as ImageIcon, Video, Loader2 } from 'lucide-react';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

export function ImageUploadField({
  label = 'Image',
  value = '',
  onChange,
  required = false,
  showError = false,
  accept = 'image/*',
  folder = 'general',
  allowFile = false,
  uploadEndpoint = '/admin/website/media/upload',
}) {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [loadingPicker, setLoadingPicker] = useState(false);
  const [mediaList, setMediaList] = useState([]);
  const [imgError, setImgError] = useState(false);

  const uploadFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setImgError(false);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await adminFetch(uploadEndpoint, {
        method: 'POST',
        body: fd,
      });
      onChange(res.data.url);
      toast.success('Uploaded successfully');
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleFileInput = async (e) => {
    const file = e.target.files?.[0];
    await uploadFile(file);
    e.target.value = '';
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    await uploadFile(file);
  };

  const openPicker = async () => {
    setPickerOpen(true);
    setLoadingPicker(true);
    try {
      const res = await adminFetch('/admin/website/media?limit=60');
      setMediaList(res.data || []);
    } catch {
      setMediaList([]);
    } finally {
      setLoadingPicker(false);
    }
  };

  const fileName = value ? value.split('/').pop() : '';
  const isVideo = /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(value || '');
  const acceptsVideo = String(accept || '').includes('video');
  const acceptsImage = String(accept || '').includes('image');

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-700">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>

      {/* Hidden input for native HTML form required validation */}
      {required && (
        <input
          type="text"
          value={value || ''}
          onChange={() => {}}
          required
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
        />
      )}

      {value ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex items-center gap-3">
          {isVideo ? (
            <video
              src={resolveMediaUrl(value)}
              controls
              className="h-20 w-28 object-cover rounded-lg border border-slate-200 bg-black shrink-0"
            />
          ) : !allowFile && !imgError ? (
            <img
              src={resolveMediaUrl(value)}
              alt={label}
              onError={() => setImgError(true)}
              className="h-20 w-28 object-cover rounded-lg border border-slate-200 bg-white shrink-0"
            />
          ) : (
            <div className="h-16 w-20 rounded-lg border border-slate-200 bg-white flex flex-col items-center justify-center text-slate-500 shrink-0">
              {allowFile ? <FileText className="w-6 h-6 text-[#0a2558]" /> : <ImageIcon className="w-6 h-6 text-slate-400" />}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-slate-800 truncate">{fileName}</div>
            <div className="flex flex-wrap gap-2 mt-2">
              <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-[11px] font-semibold transition">
                <Upload className="w-3 h-3" /> {uploading ? 'Uploading...' : 'Replace'}
                <input type="file" accept={accept} className="hidden" onChange={handleFileInput} disabled={uploading} />
              </label>
              <button
                type="button"
                onClick={openPicker}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold transition"
              >
                <FolderOpen className="w-3 h-3" /> Library
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setImgError(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition"
              >
                <X className="w-3 h-3" /> Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-4 text-center transition ${
            required && showError && !value
              ? 'border-rose-500'
              : dragOver
                ? 'border-[#1d6ef5] bg-[#1d6ef5]/5'
                : 'border-slate-300 bg-slate-50/50'
          }`}
        >
          <div className="text-xs text-slate-600 mb-2.5">
            {uploading
              ? 'Uploading file...'
              : acceptsVideo && acceptsImage
                ? 'Drag & drop a video or image here, or upload from your device'
                : acceptsVideo
                  ? 'Drag & drop a video file (MP4, WEBM, MOV) here, or upload from your device'
                  : allowFile
                    ? 'Drag & drop PDF or image here, or choose an option below'
                    : 'Drag & drop an image here, or upload from your device'}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-semibold transition">
              <Upload className="w-3.5 h-3.5" />
              {uploading
                ? 'Uploading...'
                : acceptsVideo && acceptsImage
                  ? 'Upload Video / Image'
                  : acceptsVideo
                    ? 'Upload Video'
                    : allowFile
                      ? 'Upload File'
                      : 'Upload Image'}
              <input type="file" accept={accept} className="hidden" onChange={handleFileInput} disabled={uploading} />
            </label>
            <button
              type="button"
              onClick={openPicker}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
            >
              <FolderOpen className="w-3.5 h-3.5" /> Media Library
            </button>
          </div>
        </div>
      )}

      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-xl border border-slate-200 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Select from Media Library</h3>
              <button type="button" onClick={() => setPickerOpen(false)} className="text-slate-500 hover:text-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto py-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {loadingPicker ? (
                <>
                  <div className="col-span-full flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 py-3">
                    <Loader2 className="w-4 h-4 animate-spin text-[#1d6ef5]" />
                    <span>Loading media library...</span>
                  </div>
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="border border-slate-200 rounded-xl p-2 space-y-2 animate-pulse">
                      <div className="w-full h-24 bg-slate-200 rounded-lg" />
                      <div className="h-3 w-3/4 bg-slate-200 rounded" />
                    </div>
                  ))}
                </>
              ) : mediaList.length === 0 ? (
                <p className="col-span-full text-center text-xs text-slate-500 py-8">
                  No uploaded media yet. Upload a file directly using the Upload button.
                </p>
              ) : (
                mediaList.map((m) => (
                  <button
                    key={m._id}
                    type="button"
                    onClick={() => {
                      setImgError(false);
                      onChange(m.url);
                      setPickerOpen(false);
                    }}
                    className="border border-slate-200 rounded-xl p-2 hover:border-[#1d6ef5] text-left transition"
                  >
                    {m.mimeType?.startsWith('image/') ? (
                      <img src={resolveMediaUrl(m.url)} alt={m.originalName} className="w-full h-24 object-cover rounded-lg mb-1.5" />
                    ) : m.mimeType?.startsWith('video/') || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(m.url || '') ? (
                      <div className="w-full h-24 bg-gradient-to-br from-[#0a2558] to-[#1d6ef5] rounded-lg flex flex-col items-center justify-center gap-1 mb-1.5">
                        <Video className="w-6 h-6 text-white" />
                        <span className="px-1.5 py-0.5 rounded bg-white/20 text-white text-[9px] font-extrabold uppercase">VIDEO</span>
                      </div>
                    ) : m.mimeType === 'application/pdf' || m.url?.toLowerCase().endsWith('.pdf') ? (
                      <div className="w-full h-24 bg-rose-50 border border-rose-100 rounded-lg flex flex-col items-center justify-center gap-1 mb-1.5">
                        <FileText className="w-6 h-6 text-rose-600" />
                        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-extrabold uppercase">PDF</span>
                      </div>
                    ) : (
                      <div className="w-full h-24 bg-slate-100 rounded-lg flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-slate-500 mb-1.5">
                        <FileText className="w-5 h-5 text-slate-400" />
                        <span className="truncate max-w-full px-1">{m.mimeType}</span>
                      </div>
                    )}
                    <div className="text-[11px] font-medium text-slate-700 truncate">{m.originalName}</div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
