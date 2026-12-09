'use client';

import Link from 'next/link';
import { RefreshCw, Home } from 'lucide-react';

export default function PublicError({ reset }) {
  return (
    <div className="min-h-[65vh] flex items-center justify-center bg-slate-50 px-4 py-16">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1d6ef5] flex items-center justify-center mx-auto">
          <RefreshCw className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-extrabold text-[#0a2558]">Unable to load this page</h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          We encountered a temporary connection issue. Please try again or return to the homepage.
        </p>
        <p className="text-xs text-slate-500 font-khmer">
          មានបញ្ហាបច្ចេកទេសបណ្តោះអាសន្ន។ សូមព្យាយាមម្តងទៀត ឬត្រឡប់ទៅទំព័រដើម។
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset?.()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
          >
            <Home className="w-3.5 h-3.5" /> Home
          </Link>
        </div>
      </div>
    </div>
  );
}
