export default function AdminLoading() {
  return (
    <div className="p-6 space-y-5 animate-pulse">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-6 w-56 rounded-lg bg-slate-200" />
          <div className="h-3.5 w-80 rounded bg-slate-100" />
        </div>
        <div className="h-9 w-28 rounded-xl bg-slate-200" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-slate-100 border border-slate-200/70" />
        ))}
      </div>
      <div className="h-80 rounded-2xl bg-slate-100 border border-slate-200/70" />
    </div>
  );
}
