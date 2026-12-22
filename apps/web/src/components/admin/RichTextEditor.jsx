'use client';

import { useState, useRef, useEffect } from 'react';
import { Bold, Italic, List, Heading3, Code } from 'lucide-react';
import { stripDangerousHtml } from '@/lib/api';

export function RichTextEditor({ label, value = '', onChange }) {
  const [sourceMode, setSourceMode] = useState(false);
  const editorRef = useRef(null);

  useEffect(() => {
    const safeVal = stripDangerousHtml(value || '');
    if (!sourceMode && editorRef.current && editorRef.current.innerHTML !== safeVal) {
      editorRef.current.innerHTML = safeVal;
    }
  }, [value, sourceMode]);

  const exec = (cmd, arg = null) => {
    document.execCommand(cmd, false, arg);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-semibold text-slate-700">{label}</label>}
      <div className="border border-slate-300 rounded-lg overflow-hidden bg-white">
        <div className="flex items-center justify-between px-2 py-1.5 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => exec('bold')} className="p-1.5 rounded hover:bg-slate-200" title="Bold">
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => exec('italic')} className="p-1.5 rounded hover:bg-slate-200" title="Italic">
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => exec('formatBlock', 'h3')} className="p-1.5 rounded hover:bg-slate-200" title="Heading">
              <Heading3 className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => exec('insertUnorderedList')} className="p-1.5 rounded hover:bg-slate-200" title="Bullet List">
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSourceMode((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium ${
              sourceMode ? 'bg-[#0a2558] text-white' : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Code className="w-3 h-3" /> HTML
          </button>
        </div>

        {sourceMode ? (
          <textarea
            rows={6}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            className="w-full p-3 text-xs font-mono focus:outline-none"
          />
        ) : (
          <div
            ref={editorRef}
            contentEditable
            onInput={(e) => onChange(e.currentTarget.innerHTML)}
            className="min-h-[140px] p-3 text-sm prose-school focus:outline-none"
          />
        )}
      </div>
    </div>
  );
}
