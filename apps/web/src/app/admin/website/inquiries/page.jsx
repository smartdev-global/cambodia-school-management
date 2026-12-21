'use client';

import { useEffect, useMemo, useState } from 'react';
import { Trash2, UserPlus, Download, Search } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { StatusBadge, ConfirmModal, EmptyState, LoadingSkeleton, ErrorBanner, PaginationBar } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDate } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export default function InquiriesPage() {
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [inquiries, setInquiries] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [reviewStatusFilter, setReviewStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [notesDraft, setNotesDraft] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ limit: '20', page: String(page) });
      if (typeFilter) qs.set('type', typeFilter);
      if (statusFilter) qs.set('status', statusFilter);
      if (reviewStatusFilter) qs.set('reviewStatus', reviewStatusFilter);
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim());
      const res = await adminFetch(`/admin/website/inquiries?${qs.toString()}`);
      setInquiries(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load inquiries');
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => { load(); }, [page, typeFilter, statusFilter, reviewStatusFilter, debouncedSearch]);

  const filteredInquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return inquiries;
    return inquiries.filter((inq) =>
      [inq.fullName, inq.email, inq.phone, inq.studentName, inq.message, inq.formTitle, inq.applicationCode, inq.convertedStudentCode]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [inquiries, search]);

  const updateStatus = async (id, status) => {
    try {
      await adminFetch(`/admin/website/inquiries/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
      toast.success(`Inquiry marked ${status.replace('_', ' ')}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updateReview = async (id, payload) => {
    try {
      await adminFetch(`/admin/website/inquiries/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      toast.success('Admission review updated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveNotes = async (id) => {
    try {
      await adminFetch(`/admin/website/inquiries/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ adminNotes: notesDraft[id] ?? '' }),
      });
      toast.success('Admin notes saved');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const convertToStudent = async (inq) => {
    try {
      const res = await adminFetch(`/admin/website/inquiries/${inq._id}/convert-student`, { method: 'POST' });
      toast.success(`Converted to student ${res.data.student.studentCode}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const exportCsv = () => {
    const headers = ['Date', 'Type', 'Form', 'Status', 'Full Name', 'Phone', 'Email', 'Student', 'Grade', 'Message / Responses'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = inquiries.map((inq) => {
      const respText = Array.isArray(inq.responses) && inq.responses.length > 0
        ? inq.responses.map((r) => `${r.label?.en || r.name}: ${Array.isArray(r.value) ? r.value.join(', ') : r.value}`).join(' | ')
        : inq.message;
      return [
        formatDate(inq.createdAt),
        inq.type,
        inq.formTitle || inq.formSlug || '',
        inq.status,
        inq.fullName,
        inq.phone,
        inq.email,
        inq.studentName,
        inq.gradeApplying,
        respText,
      ].map(esc).join(',');
    });
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title="Contact & Admission Inquiries"
      subtitle="Review, update status, export CSV, and enroll incoming inquiries"
      actions={
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-sm"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      }
    >
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        {/* Admissions Pipeline Summary */}
        {(typeFilter === '' || typeFilter === 'admission') && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {[
              { key: 'submitted', label: 'Submitted', tone: 'bg-slate-50 border-slate-200 text-slate-800' },
              { key: 'under_review', label: 'Under Review', tone: 'bg-blue-50 border-blue-200 text-blue-900' },
              { key: 'interview_scheduled', label: 'Interview', tone: 'bg-indigo-50 border-indigo-200 text-indigo-900' },
              { key: 'approved', label: 'Approved / Enrolled', tone: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
            ].map((stage) => {
              const count = inquiries.filter(
                (i) => i.type === 'admission' && (i.reviewStatus || 'submitted') === stage.key
              ).length;
              return (
                <div
                  key={stage.key}
                  className={`p-3 rounded-xl border text-left ${stage.tone}`}
                >
                  <div className="text-[11px] font-bold uppercase opacity-75">{stage.label}</div>
                  <div className="text-xl font-extrabold mt-0.5">{count}</div>
                </div>
              );
            })}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap gap-2">
            {['', 'contact', 'admission', 'custom'].map((t) => (
              <button
                key={t || 'all'}
                onClick={() => {
                  setPage(1);
                  setTypeFilter(t);
                  if (t && t !== 'admission') setReviewStatusFilter('');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  typeFilter === t ? 'bg-[#0a2558] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t || 'All Types'}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5">
              {['', 'new', 'in_progress', 'resolved'].map((st) => (
                <button
                  key={st || 'all-status'}
                  onClick={() => { setPage(1); setStatusFilter(st); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    statusFilter === st ? 'bg-[#1d6ef5] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st ? st.replace('_', ' ') : 'All Status'}
                </button>
              ))}
            </div>
            {(typeFilter === '' || typeFilter === 'admission') && (
              <select
                value={reviewStatusFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setPage(1);
                  setReviewStatusFilter(val);
                  if (val) setTypeFilter('admission');
                }}
                aria-label="Filter by review stage"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] cursor-pointer"
              >
                <option value="">All Review Stages</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="interview_scheduled">Interview</option>
                <option value="approved">Approved / Enrolled</option>
                <option value="waitlisted">Waitlisted</option>
                <option value="rejected">Rejected</option>
              </select>
            )}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setPage(1); setSearch(e.target.value); }}
                placeholder="Search name, phone, email, Student ID..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
              />
            </div>
          </div>
        </div>

        <ErrorBanner message={errorMsg} onRetry={load} />
        <div className="divide-y divide-slate-100">
          {loadingList ? (
            <LoadingSkeleton rows={5} />
          ) : filteredInquiries.length === 0 ? (
            <EmptyState title="No inquiries found" subtitle="Incoming contact & admission submissions will appear here." />
          ) : (
            filteredInquiries.map((inq) => (
              <div key={inq._id} className="virtual-row py-4 flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">{inq.type}</span>
                    {inq.applicationCode && (
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {inq.applicationCode}
                      </span>
                    )}
                    {inq.formTitle && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-[#1d6ef5]">
                        {inq.formTitle}
                      </span>
                    )}
                    <StatusBadge status={inq.status} />
                    {inq.convertedStudentCode && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Enrolled: {inq.convertedStudentCode}
                      </span>
                    )}
                    <span className="font-semibold text-sm text-slate-900">{inq.fullName}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {inq.phone} {inq.email ? `• ${inq.email}` : ''} {inq.studentName ? `• Student: ${inq.studentName} (${inq.gradeApplying})` : ''}
                  </div>
                  {Array.isArray(inq.responses) && inq.responses.length > 0 ? (
                    <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 rounded-xl p-3 border border-slate-100">
                      {inq.responses.map((resp, idx) => {
                        const displayVal = Array.isArray(resp.value) ? resp.value.join(', ') : String(resp.value ?? '');
                        if (!displayVal) return null;
                        return (
                          <div key={resp.fieldId || idx} className="text-xs">
                            <span className="font-semibold text-slate-500">{resp.label?.en || resp.name}: </span>
                            <span className="text-slate-800">{displayVal}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-700 mt-2">{inq.message}</p>
                  )}
                  {inq.type === 'admission' && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 bg-indigo-50/60 border border-indigo-100 rounded-xl px-3 py-2">
                      <span className="text-[11px] font-bold uppercase text-indigo-900">Admission Review:</span>
                      <select
                        value={inq.reviewStatus || 'submitted'}
                        onChange={(e) => updateReview(inq._id, { reviewStatus: e.target.value })}
                        className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                      >
                        <option value="submitted">Submitted</option>
                        <option value="under_review">Under Review</option>
                        <option value="interview_scheduled">Interview Scheduled</option>
                        <option value="approved">Approved</option>
                        <option value="waitlisted">Waitlisted</option>
                        <option value="rejected">Rejected</option>
                      </select>
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                        Interview:
                        <input
                          type="date"
                          value={inq.interviewDate ? String(inq.interviewDate).slice(0, 10) : ''}
                          onChange={(e) =>
                            updateReview(inq._id, {
                              interviewDate: e.target.value || null,
                              ...(e.target.value ? { reviewStatus: 'interview_scheduled' } : {}),
                            })
                          }
                          className="rounded-lg border border-indigo-200 bg-white px-2 py-1 text-xs text-slate-800"
                        />
                      </label>
                    </div>
                  )}
                  <div className="mt-2.5 flex items-center gap-2 max-w-md">
                    <input
                      type="text"
                      placeholder="Add internal admin note..."
                      value={notesDraft[inq._id] ?? inq.adminNotes ?? ''}
                      onChange={(e) => setNotesDraft({ ...notesDraft, [inq._id]: e.target.value })}
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => saveNotes(inq._id)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {inq.type === 'admission' && !inq.convertedStudentId && hasPermission('school.students.manage') && (
                    <button
                      onClick={() => convertToStudent(inq)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Enroll Student
                    </button>
                  )}
                  {['new', 'in_progress', 'resolved'].map((st) => (
                    <button
                      key={st}
                      onClick={() => updateStatus(inq._id, st)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold capitalize border ${
                        inq.status === st ? 'bg-[#0a2558] text-white border-[#0a2558]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                  <button onClick={() => setDeleteTarget(inq)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        <PaginationBar meta={meta} onPageChange={setPage} />
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Inquiry"
        message={`Delete inquiry from "${deleteTarget?.fullName}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/website/inquiries/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Inquiry deleted');
            setDeleteTarget(null);
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </AdminShell>
  );
}
