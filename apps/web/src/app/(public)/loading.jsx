export default function PublicLoading() {
  return (
    <div className="min-h-[65vh] bg-slate-50 animate-pulse">
      <div className="bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] py-14">
        <div className="max-w-7xl mx-auto px-4 space-y-3">
          <div className="h-8 w-64 bg-white/20 rounded-xl" />
          <div className="h-4 w-96 max-w-full bg-white/15 rounded-lg" />
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="h-48 bg-slate-200" />
            <div className="p-5 space-y-3">
              <div className="h-4 w-20 bg-slate-200 rounded-full" />
              <div className="h-5 w-3/4 bg-slate-200 rounded-lg" />
              <div className="h-3.5 w-full bg-slate-100 rounded" />
              <div className="h-3.5 w-2/3 bg-slate-100 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
