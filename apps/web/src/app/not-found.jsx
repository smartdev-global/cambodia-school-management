import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center max-w-md shadow-sm space-y-3">
        <div className="text-5xl font-extrabold text-[#1d6ef5]">404</div>
        <h1 className="text-xl font-extrabold text-[#0a2558]">Page Not Found</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          The page you are looking for does not exist or has been moved.
        </p>
        <p className="text-xs text-slate-500 font-khmer">
          រកមិនឃើញទំព័រនេះទេ ឬទំព័រត្រូវបានផ្លាស់ប្តូរទីតាំង។
        </p>
        <div className="pt-3">
          <Link
            href="/"
            className="inline-flex items-center px-6 py-2.5 rounded-full bg-[#0a2558] text-white text-xs font-bold hover:bg-[#154296] transition shadow-sm"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
