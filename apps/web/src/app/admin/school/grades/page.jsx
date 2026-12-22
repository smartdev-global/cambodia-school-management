'use client';

import { useEffect, useState, useMemo } from 'react';
import { ClipboardList, Save, Printer, FileText, X, Search, Download } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch, getApiBase } from '@/lib/api';
import { downloadCsv } from '@/lib/csvExport';
import { useToast } from '@/context/ToastContext';

const TERMS = [
  ['midterm', 'Midterm Exam'],
  ['final', 'Final Exam'],
  ['semester_1', 'Semester 1'],
  ['semester_2', 'Semester 2'],
  ['monthly_1', 'Month 1'],
  ['monthly_2', 'Month 2'],
  ['monthly_3', 'Month 3'],
];

const gradeColor = (g) => {
  if (g === 'A') return 'bg-emerald-100 text-emerald-800';
  if (g === 'B') return 'bg-blue-100 text-blue-800';
  if (g === 'C') return 'bg-indigo-100 text-indigo-800';
  if (g === 'D' || g === 'E') return 'bg-amber-100 text-amber-800';
  if (g === 'F') return 'bg-rose-100 text-rose-800';
  return 'bg-slate-100 text-slate-500';
};

function calcGrade(val, max = 100) {
  if (val === '' || val === null || val === undefined) return '';
  const pct = max > 0 ? (Number(val) / Number(max)) * 100 : 0;
  if (pct >= 90) return 'A';
  if (pct >= 80) return 'B';
  if (pct >= 70) return 'C';
  if (pct >= 60) return 'D';
  if (pct >= 50) return 'E';
  return 'F';
}

export default function GradesPage() {
  const { toast } = useToast();
  const [options, setOptions] = useState({ classrooms: [], subjects: [], academicYears: [] });
  const [classroomId, setClassroomId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [academicYearId, setAcademicYearId] = useState('');
  const [term, setTerm] = useState('midterm');
  const [maxScore, setMaxScore] = useState(100);
  const [branchFilter, setBranchFilter] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );

  const [rows, setRows] = useState([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [reportCard, setReportCard] = useState(null);
  const [schoolSettings, setSchoolSettings] = useState(null);

  useEffect(() => {
    adminFetch('/admin/school/academics/options')
      .then((res) => {
        const d = res.data || {};
        setOptions({
          classrooms: d.classrooms || [],
          subjects: d.subjects || [],
          academicYears: d.academicYears || [],
        });
        if (d.subjects?.[0]?._id) setSubjectId((prev) => prev || d.subjects[0]._id);
        const curYr = (d.academicYears || []).find((y) => y.isCurrent) || d.academicYears?.[0];
        if (curYr?._id) setAcademicYearId((prev) => prev || curYr._id);
      })
      .catch(() => {});

    fetch(`${getApiBase()}/public/settings`)
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (s?.data) setSchoolSettings(s.data); })
      .catch(() => {});

    const onBranch = (e) => setBranchFilter(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  const loadSheet = async () => {
    if (!subjectId) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ subjectId, term });
      if (classroomId) qs.set('classroomId', classroomId);
      if (academicYearId) qs.set('academicYearId', academicYearId);
      if (branchFilter) qs.set('branchId', branchFilter);
      const res = await adminFetch(`/admin/school/grades/sheet?${qs.toString()}`);
      setRows(res.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load score sheet');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSheet(); }, [classroomId, subjectId, academicYearId, term, branchFilter]);

  const handleSaveAll = async () => {
    if (!subjectId) return;
    setSaving(true);
    try {
      const entries = rows
        .filter((r) => r.score !== '' && r.score !== null && r.score !== undefined)
        .map((r) => ({ studentId: r.student._id, score: Number(r.score), remarks: r.remarks || '' }));
      const res = await adminFetch('/admin/school/grades/bulk', {
        method: 'POST',
        body: JSON.stringify({
          subjectId,
          classroomId: classroomId || null,
          academicYearId: academicYearId || null,
          branchId: branchFilter || null,
          term,
          maxScore: Number(maxScore) || 100,
          entries,
        }),
      });
      toast.success(res.message || 'Scores saved');
      loadSheet();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openReportCard = async (studentId) => {
    try {
      const qs = new URLSearchParams({ term });
      if (academicYearId) qs.set('academicYearId', academicYearId);
      const res = await adminFetch(`/admin/school/grades/report-card/${studentId}?${qs.toString()}`);
      setReportCard(res.data || null);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePrintReportCard = () => {
    const src = document.getElementById('report-card-printable');
    if (!src) { window.print(); return; }
    document.getElementById('rc-direct-print-root')?.remove();
    document.getElementById('rc-print-style')?.remove();
    const portal = document.createElement('div');
    portal.id = 'rc-direct-print-root';
    portal.appendChild(src.cloneNode(true));
    document.body.appendChild(portal);
    const style = document.createElement('style');
    style.id = 'rc-print-style';
    style.textContent = `
      @page { size: A4 portrait; margin: 12mm; }
      @media print {
        html, body { background: #fff !important; height: auto !important; overflow: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body.printing-rc > *:not(#rc-direct-print-root) { display: none !important; }
        #rc-direct-print-root { display: block !important; width: 100% !important; }
        #rc-direct-print-root * { visibility: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      }
    `;
    document.head.appendChild(style);
    document.body.classList.add('printing-rc');
    const cleanup = () => {
      document.body.classList.remove('printing-rc');
      portal.remove();
      style.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  const filteredRows = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    const indexed = rows.map((r, idx) => ({ r, idx }));
    if (!q) return indexed;
    return indexed.filter(({ r }) =>
      [r.student?.studentCode, r.student?.fullNameEn, r.student?.fullNameKm]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [rows, studentSearch]);

  return (
    <AdminShell
      title="Grades & Report Cards"
      subtitle="Enter monthly, midterm, and final exam scores with auto A–F grades and printable student Report Cards"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={filteredRows.length === 0}
            onClick={() => {
              const subjName = options.subjects.find((s) => s._id === subjectId)?.name?.en || 'grades';
              downloadCsv(
                `grades-${subjName.toLowerCase().replace(/\s+/g, '-')}-${term}.csv`,
                ['Student ID', 'Name (EN)', 'Name (KM)', 'Term', 'Score', 'Max Score', 'Grade', 'Remarks'],
                filteredRows.map(({ r }) => [
                  r.student?.studentCode || '',
                  r.student?.fullNameEn || '',
                  r.student?.fullNameKm || '',
                  term,
                  r.score ?? '',
                  r.maxScore || maxScore,
                  calcGrade(r.score, r.maxScore || maxScore),
                  r.remarks || '',
                ])
              );
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button type="button" onClick={handleSaveAll} disabled={saving || rows.length === 0} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold disabled:opacity-50 cursor-pointer">
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save All Scores'}
          </button>
        </div>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={loadSheet} />

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 grid grid-cols-2 lg:grid-cols-6 gap-3">
        <select value={academicYearId} onChange={(e) => setAcademicYearId(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
          <option value="">Academic Year</option>
          {options.academicYears.map((y) => <option key={y._id} value={y._id}>{y.name?.en || y.code}</option>)}
        </select>
        <select value={classroomId} onChange={(e) => setClassroomId(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
          <option value="">All Classrooms</option>
          {options.classrooms.map((c) => <option key={c._id} value={c._id}>{c.name?.en || c.code}</option>)}
        </select>
        <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
          <option value="">Select Subject</option>
          {options.subjects.map((sb) => <option key={sb._id} value={sb._id}>{sb.name?.en || sb.code}</option>)}
        </select>
        <select value={term} onChange={(e) => setTerm(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
          {TERMS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input type="number" min="1" value={maxScore} onChange={(e) => setMaxScore(Number(e.target.value) || 100)} placeholder="Max Score" className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold" />
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={studentSearch}
            onChange={(e) => setStudentSearch(e.target.value)}
            placeholder="Search Student ID or name..."
            className="w-full rounded-lg border border-slate-300 pl-8 pr-2.5 py-2 text-xs font-semibold"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        {loading ? (
          <LoadingSkeleton rows={6} />
        ) : !subjectId ? (
          <EmptyState title="Select a subject" message="Choose a subject above to enter scores." />
        ) : rows.length === 0 ? (
          <EmptyState title="No students found" message="Enroll or assign students to this classroom first." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[680px] text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                  <th className="py-3 px-3">Student</th>
                  <th className="py-3 px-3 w-28">Score (/ {maxScore})</th>
                  <th className="py-3 px-3 w-20 text-center">Grade</th>
                  <th className="py-3 px-3">Remarks</th>
                  <th className="py-3 px-3 text-right w-32">Report Card</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map(({ r, idx }) => {
                  const lg = calcGrade(r.score, maxScore);
                  return (
                    <tr key={r.student._id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{r.student.fullNameEn}</div>
                        <div className="text-[10px] font-mono text-slate-500">{r.student.studentCode}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min="0"
                          max={maxScore}
                          step="0.5"
                          value={r.score}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, score: e.target.value };
                            setRows(next);
                          }}
                          className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`inline-block w-8 py-0.5 rounded-full text-[11px] font-black ${gradeColor(lg)}`}>{lg || '—'}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          value={r.remarks}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, remarks: e.target.value };
                            setRows(next);
                          }}
                          placeholder="Optional note..."
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button type="button" onClick={() => openReportCard(r.student._id)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-[#0a2558] cursor-pointer">
                          <FileText className="w-3 h-3" /> View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Report Card Modal */}
      {reportCard && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0a2558] flex items-center gap-1.5"><ClipboardList className="w-4 h-4" /> Student Report Card</h3>
              <div className="flex gap-2">
                <button type="button" onClick={handlePrintReportCard} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2558] text-white text-xs font-bold cursor-pointer"><Printer className="w-3.5 h-3.5" /> Print</button>
                <button type="button" onClick={() => setReportCard(null)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
            </div>
            <div id="report-card-printable" className="border-2 border-[#0a2558] rounded-xl p-6 space-y-4 bg-white">
              <div className="flex items-center justify-between border-b-2 border-[#d4af37] pb-3">
                <div>
                  <div className="text-lg font-black text-[#0a2558]">{reportCard.student?.branchId?.name?.en || schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap'}</div>
                  <div className="text-xs text-slate-500">Academic Report Card • {TERMS.find(([k]) => k === reportCard.term)?.[1] || reportCard.term}</div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-black ${reportCard.summary?.result === 'PASS' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                  {reportCard.summary?.result}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><strong>Student:</strong> {reportCard.student?.fullNameEn}</div>
                <div className="text-right"><strong>ID:</strong> <span className="font-mono">{reportCard.student?.studentCode}</span></div>
                <div><strong>Grade:</strong> {reportCard.student?.gradeId?.name?.en || reportCard.student?.gradeLevel}</div>
                <div className="text-right"><strong>Average:</strong> {reportCard.summary?.averagePct}% ({reportCard.summary?.overallGrade})</div>
              </div>
              <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-[#0a2558] text-white"><tr><th className="py-2 px-3 text-left">Subject</th><th className="py-2 px-3 text-right">Score</th><th className="py-2 px-3 text-center">Grade</th><th className="py-2 px-3 text-left">Remarks</th></tr></thead>
                <tbody className="divide-y divide-slate-200">
                  {(reportCard.scores || []).map((sc) => (
                    <tr key={sc._id}>
                      <td className="py-2 px-3 font-semibold">{sc.subjectId?.name?.en || sc.subjectId?.code || 'Subject'}</td>
                      <td className="py-2 px-3 text-right font-bold">{sc.score} / {sc.maxScore}</td>
                      <td className="py-2 px-3 text-center font-black">{sc.letterGrade}</td>
                      <td className="py-2 px-3 text-slate-600">{sc.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
