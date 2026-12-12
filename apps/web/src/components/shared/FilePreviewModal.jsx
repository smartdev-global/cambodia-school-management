'use client';

import { FileText, Download, ExternalLink, X, Video } from 'lucide-react';
import { isPdfUrl, getAttachmentUrl, downloadMediaFile, resolveMediaUrl } from '@/lib/api';

export function FilePreviewModal({ file, onClose }) {
  if (!file || !file.url) return null;

  const name = file.name || file.url.split('/').pop() || 'file';
  const pdf = isPdfUrl(file.url, name) || file.mimeType === 'application/pdf';
  const video =
    file.mimeType?.startsWith('video/') || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(file.url || '');
  const viewUrl = pdf ? getAttachmentUrl(file.url, name, false) : resolveMediaUrl(file.url);

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2 min-w-0">
            {video ? (
              <Video className="w-4 h-4 text-[#1d6ef5] shrink-0" />
            ) : (
              <FileText className="w-4 h-4 text-[#1d6ef5] shrink-0" />
            )}
            <span className="text-sm font-bold text-[#0a2558] truncate">{name}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadMediaFile(file.url, name)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download
            </button>
            <a
              href={viewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-100 overflow-auto min-h-[60vh] flex items-center justify-center p-2">
          {pdf ? (
            <iframe
              src={viewUrl}
              title={name}
              className="w-full h-[75vh] rounded-lg bg-white border border-slate-200"
            />
          ) : video ? (
            <video
              src={viewUrl}
              controls
              autoPlay
              playsInline
              className="w-full max-h-[75vh] rounded-lg bg-black"
            />
          ) : (
            <img
              src={viewUrl}
              alt={name}
              className="max-w-full max-h-[75vh] rounded-lg shadow-sm object-contain bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
}
