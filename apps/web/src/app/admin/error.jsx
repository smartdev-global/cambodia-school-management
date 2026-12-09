'use client';

import Link from 'next/link';
import { RefreshCw, LayoutDashboard } from 'lucide-react';

export default function AdminError({ error, reset }) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <RefreshCw className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-extrabold text-slate-900">Something went wrong</h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          {error?.message || 'An unexpected error occurred while rendering this admin view.'}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset?.()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reload Panel
          </button>
          <Link
            href="/admin/website"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
          >
            <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
