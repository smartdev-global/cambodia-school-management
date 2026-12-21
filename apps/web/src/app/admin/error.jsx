'use client';

import Link from 'next/link';
import { AlertTriangle, RotateCw, LayoutDashboard } from 'lucide-react';

export default function AdminError({ error, reset }) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-7 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7 text-rose-600" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-[#0a2558]">Something went wrong</h2>
          <p className="text-xs text-slate-600 mt-1.5">
            {error?.message || 'An unexpected error occurred while loading this admin page.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset?.()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            Try Again
          </button>
          <Link
            href="/admin/website"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
