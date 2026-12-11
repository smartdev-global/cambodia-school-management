'use client';

export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
          <h1 className="text-xl font-extrabold text-[#0a2558]">Something went wrong</h1>
          <p className="text-sm text-slate-600">
            An unexpected error occurred. Please try again.
          </p>
          <button
            type="button"
            onClick={() => reset?.()}
            className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold transition cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
