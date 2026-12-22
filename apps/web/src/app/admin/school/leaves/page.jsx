'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  CalendarOff,
  Plus,
  CheckCircle2,
  XCircle,
  Trash2,
  RefreshCw,
  Clock,
  Users,
  X,
  Loader2,
  Search,
  Download,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { SearchableStudentSelect } from '@/components/admin/SearchableStudentSelect';
import { ConfirmModal, LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { downloadCsv } from '@/lib/csvExport';
import { useToast } from '@/context/ToastContext';

const STATUS_BADGES = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

const LEAVE_TYPES = [
  { id: 'sick', label: 'Sick Leave' },
  { id: 'personal', label: 'Personal' },
  { id: 'family', label: 'Family' },
  { id: 'official', label: 'Official Duty' },
  { id: 'other', label: 'Other' },
];

export default function LeaveRequestsPage() {
  const { toast } = useToast();
  const [branchId, setBranchId] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ pending: 0, approved: 0, rejected: 0, onLeaveToday: 0 });
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [confirmState, setConfirmState] = useState(null); // { title, message, confirmText, variant, action }
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    personType: 'student',
    studentId: '',
    teacherId: '',
    leaveType: 'sick',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
  });

  useEffect(() => {
    const h = (e) => setBranchId(e.detail || '');
    window.addEventListener('admin-branch-change', h);
    return () => window.removeEventListener('admin-branch-change', h);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams();
      if (branchId) qs.set('branchId', branchId);
      if (statusFilter) qs.set('status', statusFilter);
      if (typeFilter) qs.set('personType', typeFilter);
      const q = qs.toString() ? `?${qs.toString()}` : '';
      const qPeople = branchId ? `?branchId=${encodeURIComponent(branchId)}&limit=250` : '?limit=250';
      const [lvRes, stRes, tcRes] = await Promise.all([
        adminFetch(`/admin/school/leaves${q}`),
        adminFetch(`/admin/school/students${qPeople}`),
        adminFetch(`/admin/school/teachers${qPeople}`),
      ]);
      setItems(lvRes.data?.items || []);
      setSummary(lvRes.data?.summary || { pending: 0, approved: 0, rejected: 0, onLeaveToday: 0 });
      setStudents(stRes.data || []);
      setTeachers(tcRes.data || []);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  }, [branchId, statusFilter, typeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminFetch('/admin/school/leaves', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      toast.success('Leave request submitted');
      setModalOpen(false);
      setForm((f) => ({ ...f, studentId: '', teacherId: '', reason: '' }));
      loadData();
    } catch (err) {
      toast.error(err?.message || 'Failed to submit leave request');
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = (id) => {
    setConfirmState({
      title: 'Approve Leave Request',
      message: 'Approve this leave request and automatically mark attendance for all selected dates?',
      confirmText: 'Approve & Sync',
      variant: 'success',
      action: async () => {
        try {
          const res = await adminFetch(`/admin/school/leaves/${id}/approve`, {
            method: 'POST',
            body: JSON.stringify({ reviewNote: 'Approved by admin' }),
          });
          toast.success(res.message || 'Leave approved & synced');
          loadData();
        } catch (err) {
          toast.error(err?.message || 'Failed to approve leave');
        }
      },
    });
  };

  const handleReject = (id) => {
    setConfirmState({
      title: 'Reject Leave Request',
      message: 'Are you sure you want to reject this leave request?',
      confirmText: 'Reject',
      variant: 'danger',
      action: async () => {
        try {
          const res = await adminFetch(`/admin/school/leaves/${id}/reject`, {
            method: 'POST',
            body: JSON.stringify({ reviewNote: 'Rejected by admin' }),
          });
          toast.success(res.message || 'Leave rejected');
          loadData();
        } catch (err) {
          toast.error(err?.message || 'Failed to reject leave');
        }
      },
    });
  };

  const handleDelete = (id) => {
    setConfirmState({
      title: 'Delete Leave Request',
      message: 'Delete this leave request record? This action cannot be undone.',
      confirmText: 'Delete',
      variant: 'danger',
      action: async () => {
        try {
          await adminFetch(`/admin/school/leaves/${id}`, { method: 'DELETE' });
          toast.success('Leave request deleted');
          loadData();
        } catch (err) {
          toast.error(err?.message || 'Failed to delete leave request');
        }
      },
    });
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [
        item.studentId?.studentCode,
        item.studentId?.fullNameEn,
        item.studentId?.fullNameKm,
        item.teacherId?.staffCode,
        item.teacherId?.fullName?.en,
        item.teacherId?.fullName?.km,
        item.reason,
        item.leaveType,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [items, search]);

  return (
    <AdminShell
      title="Leave Requests"
      subtitle="Approve student & teacher leave requests — automatically syncs Excused / Leave status into attendance"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={filteredItems.length === 0}
            onClick={() =>
              downloadCsv(
                'leave-requests.csv',
                ['Role', 'ID', 'Name', 'Leave Type', 'Start Date', 'End Date', 'Days', 'Status', 'Reason'],
                filteredItems.map((it) => [
                  it.personType || '',
                  it.personType === 'student' ? it.studentId?.studentCode || '' : it.teacherId?.staffCode || '',
                  it.personType === 'student'
                    ? it.studentId?.fullNameEn || ''
                    : it.teacherId?.fullName?.en || '',
                  it.leaveType || '',
                  it.startDate || '',
                  it.endDate || '',
                  it.daysCount || 1,
                  it.status || '',
                  it.reason || '',
                ])
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            New Leave Request
          </button>
        </div>
      }
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Pending Review', value: summary.pending, cls: 'bg-amber-50 border-amber-200 text-amber-700', icon: Clock },
          { label: 'Approved', value: summary.approved, cls: 'bg-emerald-50 border-emerald-200 text-emerald-700', icon: CheckCircle2 },
          { label: 'Rejected', value: summary.rejected, cls: 'bg-rose-50 border-rose-200 text-rose-700', icon: XCircle },
          { label: 'On Leave Today', value: summary.onLeaveToday, cls: 'bg-blue-50 border-blue-200 text-blue-700', icon: Users },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={`rounded-2xl border p-4 ${k.cls}`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold opacity-80">{k.label}</span>
                <Icon className="w-4 h-4 opacity-80" />
              </div>
              <p className="text-2xl font-extrabold">{k.value}</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 mb-4 flex flex-wrap items-center gap-3">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold"
        >
          <option value="">All Roles</option>
          <option value="student">Students</option>
          <option value="teacher">Teachers / Staff</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Student ID, name, reason..."
            className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
          />
        </div>
        <span className="text-xs text-slate-500 ml-auto">{filteredItems.length} request(s)</span>
      </div>

      {errorMsg && <ErrorBanner message={errorMsg} onRetry={loadData} />}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={5} /></div>
        ) : filteredItems.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No leave requests yet"
              message="Submit a student or teacher leave request. Approving it automatically updates attendance."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Person</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const isStu = item.personType === 'student';
                  const name = isStu
                    ? item.studentId?.fullNameEn || '—'
                    : item.teacherId?.fullName?.en || item.teacherId?.fullName?.km || '—';
                  const code = isStu ? item.studentId?.studentCode : item.teacherId?.staffCode;
                  return (
                    <tr key={item._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{name}</p>
                        <p className="text-[11px] text-slate-500">{code || '—'}</p>
                      </td>
                      <td className="px-4 py-3 capitalize font-semibold text-slate-600">{item.personType}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-semibold text-slate-800">{item.startDate}</span>
                        {item.endDate !== item.startDate && <span className="text-slate-500"> → {item.endDate}</span>}
                        <span className="block text-[10px] text-slate-400">{item.daysCount} day(s)</span>
                      </td>
                      <td className="px-4 py-3 capitalize text-slate-700">{item.leaveType}</td>
                      <td className="px-4 py-3 max-w-xs truncate text-slate-600" title={item.reason}>{item.reason}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${STATUS_BADGES[item.status] || ''}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {item.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApprove(item._id)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReject(item._id)}
                                className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 text-[11px] font-bold"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(item._id)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-500 hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">New Leave Request</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {['student', 'teacher'].map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, personType: pt, studentId: '', teacherId: '' }))}
                    className={`py-2 rounded-lg text-xs font-bold border capitalize ${
                      form.personType === pt
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {pt}
                  </button>
                ))}
              </div>

              {form.personType === 'student' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Student *</label>
                  <SearchableStudentSelect
                    items={students}
                    value={form.studentId}
                    onChange={(studentId) => setForm((f) => ({ ...f, studentId }))}
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Teacher / Staff *</label>
                  <SearchableStudentSelect
                    items={teachers}
                    value={form.teacherId}
                    isTeacher
                    onChange={(teacherId) => setForm((f) => ({ ...f, teacherId }))}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value, endDate: f.endDate < e.target.value ? e.target.value : f.endDate }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">End Date *</label>
                  <input
                    type="date"
                    required
                    min={form.startDate}
                    value={form.endDate}
                    onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Leave Type</label>
                <select
                  value={form.leaveType}
                  onChange={(e) => setForm((f) => ({ ...f, leaveType: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  {LEAVE_TYPES.map((lt) => (
                    <option key={lt.id} value={lt.id}>{lt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason *</label>
                <textarea
                  required
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                  placeholder="Enter reason for leave..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || 'Confirm'}
        message={confirmState?.message || ''}
        confirmText={confirmState?.confirmText || 'Confirm'}
        variant={confirmState?.variant || 'danger'}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          const fn = confirmState?.action;
          setConfirmState(null);
          if (fn) await fn();
        }}
      />
    </AdminShell>
  );
}
