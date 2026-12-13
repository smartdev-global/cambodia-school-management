'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  ClipboardCheck,
  Save,
  CheckCheck,
  XCircle,
  Download,
  BarChart3,
  Calendar,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  LoadingSkeleton,
  ErrorBanner,
  EmptyState,
} from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const STATUS_OPTS = [
  { id: 'present', short: 'P', label: 'Present', activeCls: 'bg-emerald-600 text-white border-emerald-600' },
  { id: 'absent', short: 'A', label: 'Absent', activeCls: 'bg-rose-600 text-white border-rose-600' },
  { id: 'late', short: 'L', label: 'Late', activeCls: 'bg-amber-500 text-white border-amber-500' },
  { id: 'excused', short: 'E', label: 'Excused', activeCls: 'bg-blue-600 text-white border-blue-600' },
];

export default function StudentAttendancePage() {
  const { toast } = useToast();
  const [tab, setTab] = useState('daily');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const [branches, setBranches] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [branchId, setBranchId] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );
  const [teacherId, setTeacherId] = useState('');
  const [classroomId, setClassroomId] = useState('');
  const [subjectId, setSubjectId] = useState('');

  const [rows, setRows] = useState([]);
  const [reportRows, setReportRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const onBranch = (e) => setBranchId(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  useEffect(() => {
    Promise.all([
      adminFetch('/admin/school/branches?limit=100'),
      adminFetch('/admin/school/academics/options'),
    ])
      .then(([brRes, optRes]) => {
        setBranches(brRes.data || []);
        setTeachers(optRes.data?.teachers || []);
        setClassrooms(optRes.data?.classrooms || []);
        setSubjects(optRes.data?.subjects || []);
      })
      .catch(() => {});
  }, []);

  const loadDaily = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ date });
      if (branchId) qs.set('branchId', branchId);
      if (teacherId) qs.set('teacherId', teacherId);
      if (classroomId) qs.set('classroomId', classroomId);
      if (subjectId) qs.set('subjectId', subjectId);
      const res = await adminFetch(`/admin/school/attendance/sheet?${qs.toString()}`);
      setRows(res.data?.rows || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load attendance sheet');
    } finally {
      setLoading(false);
    }
  };

  const loadReport = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ month });
      if (branchId) qs.set('branchId', branchId);
      if (teacherId) qs.set('teacherId', teacherId);
      if (classroomId) qs.set('classroomId', classroomId);
      if (subjectId) qs.set('subjectId', subjectId);
      const res = await adminFetch(`/admin/school/attendance/report?${qs.toString()}`);
      setReportRows(res.data?.rows || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load monthly attendance report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'daily') loadDaily();
    else loadReport();
  }, [tab, date, month, branchId, teacherId, classroomId, subjectId]);

  const setStudentStatus = (studentId, status) => {
    setRows((prev) => prev.map((r) => (r.student._id === studentId ? { ...r, status } : r)));
  };

  const setStudentNote = (studentId, note) => {
    setRows((prev) => prev.map((r) => (r.student._id === studentId ? { ...r, note } : r)));
  };

  const markAll = (status) => {
    setRows((prev) => prev.map((r) => ({ ...r, status })));
  };

  const handleSave = async () => {
    if (rows.length === 0) return;
    setSaving(true);
    try {
      const res = await adminFetch('/admin/school/attendance/bulk', {
        method: 'POST',
        body: JSON.stringify({
          date,
          branchId: branchId || null,
          classroomId: classroomId || null,
          subjectId: subjectId || null,
          records: rows.map((r) => ({
            studentId: r.student._id,
            status: r.status,
            note: r.note || '',
          })),
        }),
      });
      toast.success(res.message || 'Attendance saved');
      loadDaily();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const summary = useMemo(() => ({
    total: rows.length,
    present: rows.filter((r) => r.status === 'present').length,
    absent: rows.filter((r) => r.status === 'absent').length,
    late: rows.filter((r) => r.status === 'late').length,
    excused: rows.filter((r) => r.status === 'excused').length,
  }), [rows]);

  const exportReportCsv = () => {
    const headers = ['Code', 'Student Name (EN)', 'Student Name (KM)', 'Grade', 'Room', 'Total Days', 'Present', 'Absent', 'Late', 'Excused', 'Rate %'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const body = reportRows.map((r) => [
      r.student.studentCode, r.student.fullNameEn, r.student.fullNameKm,
      r.student.gradeLevel, r.student.classroom, r.total, r.present, r.absent, r.late, r.excused, `${r.attendanceRate}%`,
    ].map(esc).join(','));
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...body].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-report-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title="Student Attendance"
      subtitle="Daily roll-call marking and monthly attendance statistics"
      actions={
        <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setTab('daily')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${tab === 'daily' ? 'bg-[#0a2558] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" /> Daily Roll Call
          </button>
          <button
            type="button"
            onClick={() => setTab('report')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${tab === 'report' ? 'bg-[#0a2558] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> Monthly Summary
          </button>
        </div>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={tab === 'daily' ? loadDaily : loadReport} />

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 grid grid-cols-2 md:grid-cols-5 gap-3">
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3" /> {tab === 'daily' ? 'Date' : 'Month'}
          </label>
          {tab === 'daily' ? (
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold" />
          ) : (
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold" />
          )}
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Branch</label>
          <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b._id} value={b._id}>{b.name?.en || b.code}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Teacher</label>
          <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
            <option value="">All Teachers</option>
            {teachers.map((t) => (
              <option key={t._id} value={t._id}>{t.fullName?.en || t.staffCode}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Classroom</label>
          <select value={classroomId} onChange={(e) => setClassroomId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
            <option value="">All Classrooms</option>
            {classrooms.map((r) => (
              <option key={r._id} value={r._id}>{r.name?.en || r.code}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Subject (Optional)</label>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
            <option value="">Daily Homeroom</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>{s.name?.en || s.code} ({s.code})</option>
            ))}
          </select>
        </div>
      </div>

      {tab === 'daily' ? (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">Total: {summary.total}</span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">Present: {summary.present}</span>
              <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">Absent: {summary.absent}</span>
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-700">Late: {summary.late}</span>
              <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-700">Excused: {summary.excused}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => markAll('present')} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold">
                <CheckCheck className="w-3.5 h-3.5" /> Mark All Present
              </button>
              <button type="button" onClick={() => markAll('absent')} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold">
                <XCircle className="w-3.5 h-3.5" /> Mark All Absent
              </button>
              <button type="button" onClick={handleSave} disabled={saving || rows.length === 0} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold disabled:opacity-60">
                <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          </div>

          {loading ? (
            <LoadingSkeleton rows={6} />
          ) : rows.length === 0 ? (
            <EmptyState title="No active students found" message="Select another classroom/branch or enroll students first." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[680px] text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wide font-bold text-slate-500">
                    <th className="py-3 px-3">Student</th>
                    <th className="py-3 px-3">Grade / Room</th>
                    <th className="py-3 px-3">Attendance Status</th>
                    <th className="py-3 px-3">Total Session</th>
                    <th className="py-3 px-3">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.student._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          {r.student.photoUrl ? (
                            <img src={resolveMediaUrl(r.student.photoUrl)} alt={r.student.fullNameEn} className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-blue-50 text-[#0a2558] flex items-center justify-center text-xs font-bold">
                              {(r.student.fullNameEn || 'S').charAt(0)}
                            </div>
                          )}
                          <div>
                            <div className="text-xs font-semibold text-slate-900">{r.student.fullNameEn}</div>
                            <div className="text-[11px] text-slate-500 font-khmer">{r.student.fullNameKm} • <span className="font-mono">{r.student.studentCode}</span></div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">
                        {r.student.gradeId?.name?.en || r.student.gradeLevel || '—'}
                        {r.student.classroomId?.name?.en || r.student.classroom ? ` • ${r.student.classroomId?.name?.en || r.student.classroom}` : ''}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex gap-1.5">
                          {STATUS_OPTS.map((opt) => {
                            const active = r.status === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setStudentStatus(r.student._id, opt.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                  active ? opt.activeCls : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap">
                        {(() => {
                          const total = Number(r.totalSessions || 0);
                          // Every checked attendance day (Present, Absent, Late, Excused) counts as 1 session
                          const delta = r.isSaved ? 0 : 1;
                          const projectedUsed = Math.max(0, Number(r.usedSessions || 0) + delta);
                          if (total <= 0) {
                            return (
                              <div className="flex flex-col items-start gap-0.5">
                                <span className="text-[11px] font-bold text-slate-600">
                                  {projectedUsed} session{projectedUsed === 1 ? '' : 's'} used
                                </span>
                                <span className="text-[10px] text-amber-600">
                                  Select a subject or set Total Sessions
                                </span>
                              </div>
                            );
                          }
                          const remaining = Math.max(0, total - projectedUsed);
                          const badgeCls =
                            remaining === 0
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : remaining <= 3
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-blue-50 text-[#0a2558] border-blue-200';
                          return (
                            <div className="flex flex-col items-start gap-0.5">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-extrabold text-xs ${badgeCls}`}>
                                <span>{remaining}</span>
                                <span className="font-normal text-[10px] opacity-75">/ {total} sessions</span>
                              </span>
                              <span className="text-[10px] text-slate-500">
                                {r.isSaved
                                  ? `Total ${total} • -1 counted`
                                  : `Total ${total} • -1 on save`}
                              </span>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-3">
                        <input
                          placeholder="Optional note..."
                          value={r.note}
                          onChange={(e) => setStudentNote(r.student._id, e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold">Monthly Report — {month} ({reportRows.length} students)</h3>
            <button type="button" onClick={exportReportCsv} disabled={reportRows.length === 0} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 disabled:opacity-50">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          {loading ? (
            <LoadingSkeleton rows={5} />
          ) : reportRows.length === 0 ? (
            <EmptyState title="No attendance records for this month" message="Mark daily attendance first to see monthly summaries." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[680px] text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                    <th className="py-3 px-3">Student</th>
                    <th className="py-3 px-3 text-center">Days</th>
                    <th className="py-3 px-3 text-center text-emerald-700">Present</th>
                    <th className="py-3 px-3 text-center text-rose-700">Absent</th>
                    <th className="py-3 px-3 text-center text-amber-700">Late</th>
                    <th className="py-3 px-3 text-center text-blue-700">Excused</th>
                    <th className="py-3 px-3 w-40">Attendance Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reportRows.map((r) => {
                    const barCls = r.attendanceRate >= 90 ? 'bg-emerald-500' : r.attendanceRate >= 75 ? 'bg-amber-500' : 'bg-rose-500';
                    return (
                      <tr key={r.studentId} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3">
                          <div className="text-xs font-semibold text-slate-900">{r.student.fullNameEn}</div>
                          <div className="text-[11px] text-slate-500 font-khmer">{r.student.fullNameKm} • {r.student.studentCode}</div>
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-bold">{r.total}</td>
                        <td className="py-3 px-3 text-center text-xs font-bold text-emerald-700">{r.present}</td>
                        <td className="py-3 px-3 text-center text-xs font-bold text-rose-700">{r.absent}</td>
                        <td className="py-3 px-3 text-center text-xs font-bold text-amber-700">{r.late}</td>
                        <td className="py-3 px-3 text-center text-xs font-bold text-blue-700">{r.excused}</td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div className={`h-full ${barCls}`} style={{ width: `${r.attendanceRate}%` }} />
                            </div>
                            <span className="text-xs font-bold w-9 text-right">{r.attendanceRate}%</span>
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
      )}
    </AdminShell>
  );
}
