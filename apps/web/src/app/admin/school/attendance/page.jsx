'use client';

import { useEffect, useState, useMemo } from 'react';
import QRCode from 'qrcode';
import {
  ClipboardCheck,
  Save,
  CheckCheck,
  XCircle,
  Download,
  BarChart3,
  Calendar,
  QrCode,
  Printer,
  RefreshCw,
  MapPin,
  X,
  Search,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  LoadingSkeleton,
  ErrorBanner,
  EmptyState,
} from '@/components/admin/AdminUi';
import { adminFetch, getApiBase, resolveMediaUrl } from '@/lib/api';
import { downloadWallQrPosterPng } from '@/lib/qrPosterDownload';
import { downloadCsv } from '@/lib/csvExport';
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
  const [studentSearch, setStudentSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [schoolSettings, setSchoolSettings] = useState(null);

  // Student Wall QR Poster Modal
  const [posterOpen, setPosterOpen] = useState(false);
  const [posterBranchId, setPosterBranchId] = useState('');
  const [posterData, setPosterData] = useState(null);
  const [posterRadius, setPosterRadius] = useState(150);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [loadingPoster, setLoadingPoster] = useState(false);

  const loadPoster = async (bId, opts = {}) => {
    if (!bId) return;
    setLoadingPoster(true);
    try {
      const res = await adminFetch(`/admin/school/branches/${bId}/qr-poster`, {
        method: 'POST',
        body: JSON.stringify(opts),
      });
      const d = res.data;
      setPosterData(d);
      setPosterRadius(d.gpsRadiusMeters || 150);
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const scanUrl = `${origin}/scan-attendance?branch=${d._id}&token=${d.qrToken}&role=student`;
      const png = await QRCode.toDataURL(scanUrl, {
        width: 520,
        margin: 2,
        color: { dark: '#0a2558', light: '#ffffff' },
      });
      setQrDataUrl(png);
    } catch (err) {
      toast.error(err.message || 'Failed to generate Student QR poster');
    } finally {
      setLoadingPoster(false);
    }
  };

  const openPosterModal = () => {
    const targetId = branchId || posterBranchId || branches.find((b) => b.isMain)?._id || branches[0]?._id;
    setPosterBranchId(targetId);
    setPosterOpen(true);
    loadPoster(targetId);
    if (!schoolSettings) {
      fetch(`${getApiBase()}/public/settings`)
        .then((r) => (r.ok ? r.json() : null))
        .then((s) => { if (s?.data) setSchoolSettings(s.data); })
        .catch(() => {});
    }
  };

  const handlePrintPoster = () => {
    const src = document.getElementById('student-wall-qr-poster-printable');
    if (!src) { window.print(); return; }
    document.getElementById('sqrp-direct-print-root')?.remove();
    document.getElementById('sqrp-print-style')?.remove();
    const portal = document.createElement('div');
    portal.id = 'sqrp-direct-print-root';
    portal.appendChild(src.cloneNode(true));
    document.body.appendChild(portal);
    const style = document.createElement('style');
    style.id = 'sqrp-print-style';
    style.textContent = `
      @page { size: A4 portrait; margin: 10mm; }
      @media print {
        html, body { background: #fff !important; height: auto !important; overflow: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body.printing-sqrp > *:not(#sqrp-direct-print-root) { display: none !important; }
        #sqrp-direct-print-root { display: block !important; width: 100% !important; }
        #sqrp-direct-print-root * { visibility: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      }
    `;
    document.head.appendChild(style);
    document.body.classList.add('printing-sqrp');
    const cleanup = () => {
      document.body.classList.remove('printing-sqrp');
      portal.remove();
      style.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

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

  const filteredRows = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.student?.studentCode, r.student?.fullNameEn, r.student?.fullNameKm]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [rows, studentSearch]);

  const filteredReportRows = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return reportRows;
    return reportRows.filter((r) =>
      [r.student?.studentCode, r.studentCode, r.student?.fullNameEn, r.student?.fullNameKm]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [reportRows, studentSearch]);

  return (
    <AdminShell
      title="Student Attendance"
      subtitle="Daily roll-call marking and monthly attendance statistics"
      actions={
        <div className="flex flex-wrap items-center gap-2">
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
          <button
            type="button"
            onClick={() => {
              const isDaily = tab === 'daily';
              downloadCsv({
                filename: isDaily ? `student-attendance-${date}.csv` : `student-attendance-summary-${month}.csv`,
                columns: isDaily
                  ? [
                      { label: 'Code', value: (r) => r.student?.studentCode || r.studentCode || '' },
                      { label: 'Name (EN)', value: (r) => r.student?.fullNameEn || r.fullNameEn || '' },
                      { label: 'Name (KM)', value: (r) => r.student?.fullNameKm || r.fullNameKm || '' },
                      { label: 'Status', key: 'status' },
                      { label: 'Note', key: 'note' },
                    ]
                  : [
                      { label: 'Code', value: (r) => r.student?.studentCode || r.studentCode || '' },
                      { label: 'Name (EN)', value: (r) => r.student?.fullNameEn || r.fullNameEn || '' },
                      { label: 'Present', key: 'present' },
                      { label: 'Absent', key: 'absent' },
                      { label: 'Late', key: 'late' },
                      { label: 'Excused', key: 'excused' },
                    ],
                rows: isDaily ? rows : reportRows,
              });
            }}
            disabled={(tab === 'daily' ? rows : reportRows).length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={openPosterModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-xs"
          >
            <QrCode className="w-3.5 h-3.5" /> Print Wall QR Poster
          </button>
        </div>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={tab === 'daily' ? loadDaily : loadReport} />

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 grid grid-cols-2 md:grid-cols-6 gap-3">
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
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Search Student</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Student ID or name..."
              className="w-full rounded-lg border border-slate-300 pl-8 pr-2.5 py-2 text-xs font-semibold"
            />
          </div>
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
                  {filteredRows.map((r) => (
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
                  {filteredReportRows.map((r) => {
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

      {/* Printable Student Wall QR Poster Modal */}
      {posterOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl my-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={posterBranchId}
                  onChange={(e) => { setPosterBranchId(e.target.value); loadPoster(e.target.value); }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                >
                  {branches.map((b) => <option key={b._id} value={b._id}>{b.name?.en || b.code}</option>)}
                </select>
                <select
                  value={posterRadius}
                  onChange={(e) => {
                    const rad = Number(e.target.value);
                    setPosterRadius(rad);
                    loadPoster(posterBranchId, { gpsRadiusMeters: rad });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold"
                >
                  {[50, 100, 150, 300, 500].map((m) => <option key={m} value={m}>GPS Radius: {m}m</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => loadPoster(posterBranchId, { regenerate: true })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Reset QR
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadWallQrPosterPng({
                      qrDataUrl,
                      branchNameEn: posterData?.name?.en || 'School Campus',
                      branchNameKm: posterData?.name?.km || '',
                      branchCode: posterData?.code || 'BRANCH',
                      logoUrl: posterData?.logoUrl || schoolSettings?.logoUrl ? resolveMediaUrl(posterData?.logoUrl || schoolSettings?.logoUrl) : '',
                      gpsRadiusMeters: posterData?.gpsRadiusMeters || 150,
                      badgeLabel: 'STUDENT ATTENDANCE QR CODE',
                      filenameSuffix: 'student',
                      steps: [
                        '1. Open your phone camera & scan this QR code.',
                        '2. Enter your Student Code (Student mode pre-set).',
                        '3. Allow Location (GPS) access & tap Check In.',
                      ],
                    })
                  }
                  disabled={!qrDataUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <button type="button" onClick={handlePrintPoster} disabled={!qrDataUrl} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2558] text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                  <Printer className="w-3.5 h-3.5" /> Print Poster
                </button>
                <button type="button" onClick={() => setPosterOpen(false)} className="p-1.5 rounded-lg border border-slate-200 cursor-pointer"><X className="w-4 h-4 text-slate-500" /></button>
              </div>
            </div>

            {loadingPoster ? (
              <div className="py-12"><LoadingSkeleton rows={4} /></div>
            ) : posterData && (
              <div
                id="student-wall-qr-poster-printable"
                style={{ backgroundColor: '#ffffff', borderColor: '#0a2558' }}
                className="rounded-2xl border-4 overflow-hidden text-center"
              >
                <div style={{ backgroundColor: '#0a2558', borderBottom: '5px solid #d4af37' }} className="px-6 py-6 text-white space-y-2">
                  {(posterData.logoUrl || schoolSettings?.logoUrl) && (
                    <img src={resolveMediaUrl(posterData.logoUrl || schoolSettings?.logoUrl)} alt="" className="w-16 h-16 object-contain rounded-2xl bg-white p-1.5 mx-auto shadow-md" />
                  )}
                  <div className="text-2xl font-black">{posterData.name?.en || 'School Campus'}</div>
                  {posterData.name?.km && <div className="font-khmer text-sm opacity-90">{posterData.name.km}</div>}
                  <div className="inline-block px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest mt-1" style={{ backgroundColor: '#facc15', color: '#0a2558' }}>
                    Student Attendance QR Code
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  <div className="inline-block p-3 rounded-2xl border-4 bg-white shadow-md" style={{ borderColor: '#d4af37' }}>
                    {qrDataUrl && <img src={qrDataUrl} alt="Student Attendance QR" className="w-60 h-60 block" />}
                  </div>

                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-full px-4 py-1.5 w-fit mx-auto">
                    <MapPin className="w-3.5 h-3.5" />
                    GPS Verified • Must be within {posterData.gpsRadiusMeters}m of campus
                  </div>

                  {(posterData.address?.en || posterData.gpsCoords) && (
                    <div className="text-[11px] text-slate-600 max-w-md mx-auto leading-snug space-y-0.5">
                      {posterData.address?.en && <div>{posterData.address.en}</div>}
                      {posterData.gpsCoords && (
                        <div className="font-mono text-[10px] text-slate-500">GPS: {posterData.gpsCoords}</div>
                      )}
                    </div>
                  )}

                  <div className="text-xs text-slate-700 space-y-1 max-w-sm mx-auto text-left bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                    <div className="font-extrabold text-[#0a2558] mb-1">How Students Check In:</div>
                    <div>1. Open your phone camera &amp; scan this QR code.</div>
                    <div>2. Enter your <strong>Student Code</strong> (pre-set to Student mode).</div>
                    <div>3. Allow <strong>Location (GPS)</strong> access &amp; tap Check In.</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
