'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Printer,
  Trash2,
  ArrowRight,
  X,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { StatusBadge, ConfirmModal, LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch, getApiBase, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';

const DAY_OPTIONS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const INITIAL = {
  studentId: '',
  toShiftId: '',
  customDays: ['Mon', 'Wed', 'Fri'],
  customStartTime: '08:00',
  customEndTime: '10:00',
  toClassroomId: '',
  effectiveDate: new Date().toISOString().slice(0, 10),
  reason: '',
  notes: '',
  applyNow: true,
};

export default function ShiftTransfersPage() {
  const { toast } = useToast();
  const [branchFilter, setBranchFilter] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [transfers, setTransfers] = useState([]);
  const [students, setStudents] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [schoolSettings, setSchoolSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState(INITIAL);
  const [showErrors, setShowErrors] = useState(false);
  const [slipTarget, setSlipTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const tQs = new URLSearchParams({ limit: '100' });
      if (branchFilter) tQs.set('branchId', branchFilter);
      if (statusFilter) tQs.set('status', statusFilter);
      if (debouncedSearch.trim()) tQs.set('search', debouncedSearch.trim());

      const tRes = await adminFetch(`/admin/school/shift-transfers?${tQs.toString()}`);
      setTransfers(tRes.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load shift transfers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const sQs = new URLSearchParams({ limit: '250' });
    if (branchFilter) sQs.set('branchId', branchFilter);
    Promise.all([
      adminFetch(`/admin/school/students?${sQs.toString()}`),
      adminFetch('/admin/school/academics/options'),
    ])
      .then(([sRes, oRes]) => {
        setStudents(sRes.data || []);
        setShifts(oRes.data?.shifts || []);
        setClassrooms(oRes.data?.classrooms || []);
      })
      .catch(() => {});
  }, [branchFilter]);

  useEffect(() => {
    fetch(`${getApiBase()}/public/settings`)
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (s?.data) setSchoolSettings(s.data); })
      .catch(() => {});
    const onBranch = (e) => setBranchFilter(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  useEffect(() => { load(); }, [branchFilter, statusFilter, debouncedSearch]);

  const selectedStudent = useMemo(
    () => students.find((s) => s._id === form.studentId) || null,
    [students, form.studentId]
  );

  const stats = useMemo(() => ({
    total: transfers.length,
    pending: transfers.filter((t) => t.status === 'pending').length,
    completed: transfers.filter((t) => t.status === 'completed').length,
    rejected: transfers.filter((t) => t.status === 'rejected').length,
  }), [transfers]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.studentId || !form.toShiftId || !form.reason.trim()) {
      toast.error('Please select a student, new shift/time, and reason');
      return;
    }
    if (form.toShiftId === 'custom' && (!form.customStartTime || !form.customEndTime)) {
      toast.error('Please choose start time and end time');
      return;
    }
    setSaving(true);
    try {
      const isCustom = form.toShiftId === 'custom';
      const customDaysStr = isCustom ? (form.customDays || []).join('–') : '';
      const res = await adminFetch('/admin/school/shift-transfers', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          toShiftId: isCustom ? null : form.toShiftId,
          customDays: customDaysStr,
          customStartTime: form.customStartTime || '',
          customEndTime: form.customEndTime || '',
          toClassroomId: form.toClassroomId || null,
        }),
      });
      toast.success(res.message || 'Shift transfer saved');
      setForm(INITIAL);
      setShowErrors(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (tr) => {
    try {
      await adminFetch(`/admin/school/shift-transfers/${tr._id}/apply`, { method: 'POST' });
      toast.success('Transfer approved & applied to student');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReject = async (tr) => {
    try {
      await adminFetch(`/admin/school/shift-transfers/${tr._id}/reject`, { method: 'POST', body: JSON.stringify({}) });
      toast.success('Transfer request rejected');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePrintSlip = () => {
    const src = document.getElementById('transfer-slip-printable');
    if (!src) { window.print(); return; }
    document.getElementById('tr-direct-print-root')?.remove();
    document.getElementById('tr-print-style')?.remove();
    const portal = document.createElement('div');
    portal.id = 'tr-direct-print-root';
    portal.appendChild(src.cloneNode(true));
    document.body.appendChild(portal);
    const style = document.createElement('style');
    style.id = 'tr-print-style';
    style.textContent = `
      @page { size: A4 portrait; margin: 14mm; }
      @media print {
        html, body { background: #fff !important; height: auto !important; overflow: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body.printing-tr > *:not(#tr-direct-print-root) { display: none !important; }
        #tr-direct-print-root { display: block !important; width: 100% !important; }
        #tr-direct-print-root * { visibility: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      }
    `;
    document.head.appendChild(style);
    document.body.classList.add('printing-tr');
    const cleanup = () => {
      document.body.classList.remove('printing-tr');
      portal.remove();
      style.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  return (
    <AdminShell
      title="Student Shift / Time Transfers"
      subtitle="Transfer students between study shifts or classrooms with full approval & audit history"
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#0a2558] flex items-center justify-center"><ArrowRightLeft className="w-5 h-5" /></div>
          <div><div className="text-xl font-extrabold text-[#0a2558]">{stats.total}</div><div className="text-[11px] text-slate-500">Total Transfers</div></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center"><Clock className="w-5 h-5" /></div>
          <div><div className="text-xl font-extrabold text-amber-700">{stats.pending}</div><div className="text-[11px] text-slate-500">Pending Approval</div></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
          <div><div className="text-xl font-extrabold text-emerald-700">{stats.completed}</div><div className="text-[11px] text-slate-500">Completed</div></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center"><XCircle className="w-5 h-5" /></div>
          <div><div className="text-xl font-extrabold text-rose-700">{stats.rejected}</div><div className="text-[11px] text-slate-500">Rejected</div></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transfer Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold text-[#0a2558] flex items-center gap-1.5">
            <ArrowRightLeft className="w-4 h-4" /> New Shift Transfer
          </h2>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Student <span className="text-rose-500">*</span></label>
            <select
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              className={`w-full rounded-lg border px-2.5 py-2 text-xs bg-white ${showErrors && !form.studentId ? 'border-rose-500' : 'border-slate-300'}`}
            >
              <option value="">-- Select Student --</option>
              {students.map((s) => (
                <option key={s._id} value={s._id}>{s.fullNameEn} ({s.studentCode})</option>
              ))}
            </select>
          </div>

          {selectedStudent && (
            <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-100 text-[11px] space-y-0.5">
              <div><strong>Current Shift:</strong> {selectedStudent.shiftId?.name?.en || selectedStudent.studyShift || '—'} {selectedStudent.shiftId?.startTime ? `(${selectedStudent.shiftId.startTime}–${selectedStudent.shiftId.endTime})` : ''}</div>
              <div><strong>Current Classroom:</strong> {selectedStudent.classroomId?.name?.en || selectedStudent.classroom || '—'}</div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">New Shift <span className="text-rose-500">*</span></label>
            <select
              value={form.toShiftId}
              onChange={(e) => {
                const val = e.target.value;
                const picked = shifts.find((sh) => sh._id === val);
                setForm({
                  ...form,
                  toShiftId: val,
                  customStartTime: picked?.startTime || form.customStartTime,
                  customEndTime: picked?.endTime || form.customEndTime,
                });
              }}
              className={`w-full rounded-lg border px-2.5 py-2 text-xs bg-white ${showErrors && !form.toShiftId ? 'border-rose-500' : 'border-slate-300'}`}
            >
              <option value="">-- Select New Shift --</option>
              {shifts.map((sh) => (
                <option key={sh._id} value={sh._id}>
                  {sh.name?.en || sh.code}
                </option>
              ))}
              <option value="custom">Custom Shift</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Study Time (Start – End)</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="time"
                value={form.customStartTime}
                onChange={(e) => setForm({ ...form, customStartTime: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
              />
              <input
                type="time"
                value={form.customEndTime}
                onChange={(e) => setForm({ ...form, customEndTime: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
              />
            </div>
          </div>

          {form.toShiftId === 'custom' && (
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Study Days</label>
              <div className="flex flex-wrap gap-1.5">
                {DAY_OPTIONS.map((d) => {
                  const selected = (form.customDays || []).includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        const cur = form.customDays || [];
                        const next = selected ? cur.filter((x) => x !== d) : [...cur, d];
                        setForm({ ...form, customDays: next });
                      }}
                      className={`px-2 py-1 rounded-md text-[10.5px] font-bold border transition cursor-pointer ${
                        selected
                          ? 'bg-[#0a2558] text-white border-[#0a2558]'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">New Classroom (Optional)</label>
            <select
              value={form.toClassroomId}
              onChange={(e) => setForm({ ...form, toClassroomId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
            >
              <option value="">Keep current classroom</option>
              {classrooms.map((c) => (
                <option key={c._id} value={c._id}>{c.name?.en || c.code}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Effective Date</label>
            <input type="date" value={form.effectiveDate} onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Reason <span className="text-rose-500">*</span></label>
            <input
              placeholder="e.g. Parent work schedule changed"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className={`w-full rounded-lg border px-2.5 py-2 text-xs ${showErrors && !form.reason.trim() ? 'border-rose-500' : 'border-slate-300'}`}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Notes (Optional)</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs" />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={form.applyNow} onChange={(e) => setForm({ ...form, applyNow: e.target.checked })} />
            Apply Immediately (skip pending approval)
          </label>

          <button type="submit" disabled={saving} className="w-full py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer disabled:opacity-60">
            {saving ? 'Saving...' : form.applyNow ? 'Transfer Shift Now' : 'Submit Transfer Request'}
          </button>
        </form>

        {/* Transfer History Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex flex-wrap gap-2 flex-1">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') load(); }}
                placeholder="Search Student ID, name, code, shift..."
                className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <span className="text-xs font-semibold text-slate-500">{transfers.length} record(s)</span>
          </div>

          {loading ? (
            <LoadingSkeleton rows={5} />
          ) : transfers.length === 0 ? (
            <EmptyState title="No shift transfers yet" message="Submit a shift/time transfer using the form on the left." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[680px] text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                    <th className="py-3 px-3">Transfer / Student</th>
                    <th className="py-3 px-3">Shift Change</th>
                    <th className="py-3 px-3">Date &amp; Reason</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transfers.map((tr) => (
                    <tr key={tr._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{tr.studentId?.fullNameEn || '—'}</div>
                        <div className="text-[10px] font-mono text-slate-500">{tr.transferCode} • {tr.studentId?.studentCode}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-1 flex-wrap text-[11px]">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">{tr.fromShiftLabel || '—'}</span>
                          <ArrowRight className="w-3 h-3 text-slate-400" />
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0a2558] font-bold">{tr.toShiftLabel}</span>
                        </div>
                        {tr.toClassroomLabel && (
                          <div className="text-[10px] text-slate-500 mt-0.5">Room: {tr.fromClassroomLabel || '—'} → {tr.toClassroomLabel}</div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800">{tr.effectiveDate}</div>
                        <div className="text-[10px] text-slate-500 max-w-[180px] truncate">{tr.reason}</div>
                      </td>
                      <td className="py-3 px-3"><StatusBadge status={tr.status} /></td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {tr.status === 'pending' && (
                            <>
                              <button type="button" onClick={() => handleApprove(tr)} className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer">
                                Approve
                              </button>
                              <button type="button" onClick={() => handleReject(tr)} className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold cursor-pointer">
                                Reject
                              </button>
                            </>
                          )}
                          <button type="button" onClick={() => setSlipTarget(tr)} className="w-7 h-7 inline-flex items-center justify-center rounded border border-slate-200 hover:bg-slate-100 text-[#0a2558] cursor-pointer" title="Print Transfer Slip">
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          {tr.status !== 'completed' && (
                            <button type="button" onClick={() => setDeleteTarget(tr)} className="w-7 h-7 inline-flex items-center justify-center rounded border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Printable Transfer Slip Modal */}
      {slipTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl my-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0a2558]">Shift Transfer Confirmation Slip</h3>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handlePrintSlip} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer">
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button type="button" onClick={() => setSlipTarget(null)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>
            </div>

            <div
              id="transfer-slip-printable"
              style={{ backgroundColor: '#ffffff', borderColor: '#0a2558' }}
              className="rounded-xl border-2 overflow-hidden text-slate-900 shadow-sm"
            >
              {/* Navy & Gold Official Header */}
              <div
                style={{ backgroundColor: '#0a2558', borderBottom: '4px solid #d4af37' }}
                className="px-6 py-5 text-white flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {(slipTarget.branchId?.logoUrl || schoolSettings?.logoUrl) && (
                    <img
                      src={resolveMediaUrl(slipTarget.branchId?.logoUrl || schoolSettings?.logoUrl)}
                      alt=""
                      className="w-12 h-12 rounded-xl object-contain bg-white p-1 shadow-sm shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-lg font-black leading-tight truncate">
                      {slipTarget.branchId?.name?.en || schoolSettings?.schoolName?.en || 'School Academy'}
                    </div>
                    <div className="text-[11px] font-semibold tracking-wider uppercase opacity-90 mt-0.5" style={{ color: '#fde68a' }}>
                      Student Shift / Time Transfer Slip
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-white/15 border border-white/20">
                    {slipTarget.transferCode}
                  </div>
                  <div className="text-[10px] opacity-80 mt-1">
                    Effective: {slipTarget.effectiveDate}
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="p-6 space-y-5">
                {/* Student Row + Status Pill */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Student Information</div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {slipTarget.studentId?.fullNameEn || '—'}
                      <span className="ml-2 font-mono text-xs font-semibold text-slate-500">
                        ({slipTarget.studentId?.studentCode || '—'})
                      </span>
                    </div>
                  </div>
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider"
                    style={
                      slipTarget.status === 'completed'
                        ? { backgroundColor: '#dcfce7', color: '#166534' }
                        : slipTarget.status === 'rejected'
                        ? { backgroundColor: '#fee2e2', color: '#991b1b' }
                        : { backgroundColor: '#fef3c7', color: '#92400e' }
                    }
                  >
                    {slipTarget.status}
                  </span>
                </div>

                {/* Visual FROM -> TO Comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-center">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Previous Shift</div>
                    <div className="text-sm font-extrabold text-slate-800">{slipTarget.fromShiftLabel || '—'}</div>
                    {slipTarget.fromClassroomLabel && (
                      <div className="text-[11px] text-slate-500">Room: {slipTarget.fromClassroomLabel}</div>
                    )}
                  </div>

                  <div
                    style={{ backgroundColor: '#0a2558', color: '#fde68a' }}
                    className="w-9 h-9 rounded-full flex items-center justify-center mx-auto shadow-xs shrink-0"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </div>

                  <div
                    style={{ backgroundColor: '#eff6ff', borderColor: '#1d6ef5' }}
                    className="rounded-xl border p-4 space-y-1"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#1d6ef5' }}>New Shift</div>
                    <div className="text-sm font-black" style={{ color: '#0a2558' }}>{slipTarget.toShiftLabel}</div>
                    {(slipTarget.toClassroomLabel || slipTarget.fromClassroomLabel) && (
                      <div className="text-[11px] text-slate-600">
                        Room: {slipTarget.toClassroomLabel || slipTarget.fromClassroomLabel}
                      </div>
                    )}
                  </div>
                </div>

                {/* Reason & Notes */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
                  <div>
                    <span className="font-bold text-slate-600">Reason: </span>
                    <span className="text-slate-900 font-medium">{slipTarget.reason}</span>
                  </div>
                  {slipTarget.notes && (
                    <div className="pt-2 border-t border-slate-100">
                      <span className="font-bold text-slate-600">Notes: </span>
                      <span className="text-slate-700">{slipTarget.notes}</span>
                    </div>
                  )}
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-2 gap-10 pt-8 text-center text-xs">
                  <div>
                    <div className="border-b border-dotted border-slate-500 h-8 mb-2" />
                    <div className="font-bold text-slate-800">Parent / Guardian</div>
                    <div className="text-[10px] text-slate-400">Signature &amp; Date</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-500 h-8 mb-2" />
                    <div className="font-bold" style={{ color: '#0a2558' }}>Approved By</div>
                    <div className="text-[10px] text-slate-400">School Office • Signature &amp; Stamp</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Transfer Request"
        message={`Delete transfer request ${deleteTarget?.transferCode}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/school/shift-transfers/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Transfer request deleted');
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
