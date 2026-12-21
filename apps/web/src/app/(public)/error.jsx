'use client';

import Link from 'next/link';
import { AlertTriangle, RotateCw, Home } from 'lucide-react';

export default function PublicError({ error, reset }) {
  return (
    <section className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-lg p-8 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-rose-600" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-[#0a2558]">Something went wrong</h1>
          <p className="font-khmer text-sm text-slate-600">មានបញ្ហាបច្ចេកទេសបន្តិចបន្តួច។ សូមព្យាយាមម្តងទៀត។</p>
          <p className="text-xs text-slate-500 pt-1">
            {error?.message || 'Unable to load this page right now. Please try again.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset?.()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold"
          >
            <Home className="w-3.5 h-3.5" />
            Go Home
          </Link>
        </div>
      </div>
    </section>
  );
}
