'use client';

import { useEffect, useState } from 'react';
import { ShieldAlert, Download, Search, RefreshCw } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { EmptyState, LoadingSkeleton, ErrorBanner, PaginationBar } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDate } from '@/lib/format';

const ACTION_BADGE = {
  LOGIN: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  LOGIN_FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
  ACCOUNT_LOCKED: 'bg-rose-100 text-rose-900 border-rose-300',
  LOGOUT: 'bg-slate-100 text-slate-700 border-slate-200',
  CREATE: 'bg-blue-50 text-blue-700 border-blue-200',
  UPDATE: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  DELETE: 'bg-rose-50 text-rose-700 border-rose-200',
  PUBLISH: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CONVERT_TO_STUDENT: 'bg-amber-50 text-amber-800 border-amber-200',
};

export default function SecurityAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ page: String(page), limit: '25' });
      if (actionFilter) qs.set('action', actionFilter);
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim());
      const res = await adminFetch(`/admin/audit-logs?${qs.toString()}`);
      setLogs(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, actionFilter, debouncedSearch]);

  const exportCsv = () => {
    const headers = ['Timestamp', 'User Email', 'Action', 'Resource', 'Resource ID', 'IP Address'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = logs.map((l) => [
      new Date(l.createdAt).toISOString(),
      l.userEmail || 'anonymous',
      l.action,
      l.resource,
      l.resourceId || '',
      l.ip || '',
    ].map(esc).join(','));
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title="Security & Activity Audit Logs"
      subtitle="Monitor authentication attempts, RBAC changes, content publishing, and student conversions"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      }
    >
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap gap-1.5">
            {['', 'LOGIN', 'LOGIN_FAILED', 'ACCOUNT_LOCKED', 'CREATE', 'UPDATE', 'PUBLISH', 'DELETE', 'CONVERT_TO_STUDENT'].map((act) => (
              <button
                key={act || 'all'}
                type="button"
                onClick={() => { setPage(1); setActionFilter(act); }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                  actionFilter === act ? 'bg-[#0a2558] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {act || 'All Actions'}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              placeholder="Search user email, resource, IP..."
              className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25"
            />
          </div>
        </div>

        <ErrorBanner message={errorMsg} onRetry={load} />

        {loading ? (
          <LoadingSkeleton rows={6} />
        ) : logs.length === 0 ? (
          <EmptyState title="No audit events found" subtitle="Security and administrative events will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-y border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 font-bold">Time</th>
                  <th className="px-3 py-2.5 font-bold">Actor</th>
                  <th className="px-3 py-2.5 font-bold">Action</th>
                  <th className="px-3 py-2.5 font-bold">Resource</th>
                  <th className="px-3 py-2.5 font-bold">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                      {formatDate(log.createdAt)} {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-800">{log.userEmail || 'anonymous'}</td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${ACTION_BADGE[log.action] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                        {log.action === 'LOGIN_FAILED' || log.action === 'ACCOUNT_LOCKED' ? <ShieldAlert className="w-3 h-3" /> : null}
                        {log.action}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 font-mono">
                      {log.resource}{log.resourceId ? ` (${String(log.resourceId).slice(-6)})` : ''}
                    </td>
                    <td className="px-3 py-2.5 text-slate-500 font-mono">{log.ip || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <PaginationBar meta={meta} onPageChange={setPage} />
      </div>
    </AdminShell>
  );
}
