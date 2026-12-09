import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#f6f5ff] flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center max-w-md shadow-sm">
        <div className="text-4xl font-extrabold text-[#6d4aff]">404</div>
        <h1 className="text-xl font-bold text-[#1e1348] mt-2">Page Not Found</h1>
        <p className="text-sm text-slate-600 mt-2">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/"
          className="inline-flex items-center mt-6 px-5 py-2.5 rounded-xl bg-[#1e1348] text-white text-xs font-bold hover:bg-[#2a1a6e] transition"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
