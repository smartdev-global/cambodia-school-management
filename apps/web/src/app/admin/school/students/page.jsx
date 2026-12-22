'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Plus,
  Lock,
  SquarePen,
  Trash2,
  Download,
  BookOpen,
  Users,
  X,
  CheckSquare,
  Square,
  Sparkles,
  History,
  RefreshCw,
  Smartphone,
  Eye,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { StudentOverviewDrawer } from '@/components/admin/StudentOverviewDrawer';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import {
  StatusBadge,
  ConfirmModal,
  LoadingSkeleton,
  ErrorBanner,
  PaginationBar,
  EmptyState,
} from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/context/ToastContext';
import { isValidPhone, sanitizeCambodiaPhone } from '@/lib/validators';
import { downloadCsv } from '@/lib/csvExport';
import { CambodiaAddressPicker, formatCambodiaAddress } from '@/components/CambodiaAddressPicker';

const INITIAL = {
  studentCode: '',
  fullNameKm: '',
  fullNameEn: '',
  gender: 'female',
  gradeLevel: '',
  academicYear: '',
  programTrack: 'bilingual',
  studyShift: '',
  classroom: '',
  branchId: '',
  academicYearId: '',
  gradeId: '',
  shiftId: '',
  classroomId: '',
  subjectIds: [],
  tuitionFeeUsd: 0,
  cambodiaAddress: {
    provinceCode: '',
    provinceName: { km: '', en: '' },
    districtCode: '',
    districtName: { km: '', en: '' },
    communeCode: '',
    communeName: { km: '', en: '' },
    villageCode: '',
    villageName: { km: '', en: '' },
    streetDetail: '',
  },
  guardianName: '',
  guardianPhone: '',
  tuitionStatus: 'paid',
  enrollmentStatus: 'active',
  photoUrl: '',
};

const INITIAL_BULK = {
  academicYearId: '',
  gradeId: '',
  shiftId: '',
  classroomId: '',
  subjectIds: [],
  subjectMode: 'replace',
  forceCapacity: false,
  note: '',
};

function idOf(val) {
  if (!val) return '';
  return typeof val === 'object' ? val._id || '' : String(val);
}

export default function StudentsManagementPage() {
  const { toast } = useToast();
  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [tuitionFilter, setTuitionFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('admin_branch_id') || '';
    return '';
  });
  const [yearFilter, setYearFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [shiftFilter, setShiftFilter] = useState('');
  const [classroomFilter, setClassroomFilter] = useState('');

  const [branches, setBranches] = useState([]);
  const [options, setOptions] = useState({
    academicYears: [],
    shifts: [],
    grades: [],
    subjects: [],
    classrooms: [],
  });

  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [overviewStudentId, setOverviewStudentId] = useState(null);

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkForm, setBulkForm] = useState(INITIAL_BULK);
  const [bulkSaving, setBulkSaving] = useState(false);

  const [sessionStats, setSessionStats] = useState({});
  const [sessionFilter, setSessionFilter] = useState('');
  const [newCourseTarget, setNewCourseTarget] = useState(null);
  const [newCourseForm, setNewCourseForm] = useState({
    subjectIds: [],
    gradeId: '',
    classroomId: '',
    startDate: new Date().toISOString().slice(0, 10),
    note: '',
  });
  const [newCourseSaving, setNewCourseSaving] = useState(false);
  const [historyTarget, setHistoryTarget] = useState(null);

  const loadOptions = async () => {
    try {
      const [res, brRes] = await Promise.all([
        adminFetch('/admin/school/academics/options'),
        adminFetch('/admin/school/branches?isActive=true&limit=100'),
      ]);
      const data = res.data || {};
      setOptions({
        academicYears: data.academicYears || [],
        shifts: data.shifts || [],
        grades: data.grades || [],
        subjects: data.subjects || [],
        classrooms: data.classrooms || [],
      });
      setBranches(brRes.data || []);
    } catch {
      // Fallback gracefully if options cannot load
    }
  };

  useEffect(() => {
    const onBranchChange = (e) => {
      setBranchFilter(e.detail || '');
      setPage(1);
    };
    window.addEventListener('admin-branch-change', onBranchChange);
    return () => window.removeEventListener('admin-branch-change', onBranchChange);
  }, []);

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ limit: '20', page: String(page), search: debouncedSearch });
      if (tuitionFilter) qs.set('tuitionStatus', tuitionFilter);
      if (branchFilter) qs.set('branchId', branchFilter);
      if (yearFilter) qs.set('academicYearId', yearFilter);
      if (monthFilter) qs.set('month', monthFilter);
      if (gradeFilter) qs.set('gradeId', gradeFilter);
      if (shiftFilter) qs.set('shiftId', shiftFilter);
      if (classroomFilter) qs.set('classroomId', classroomFilter);
      const statsQs = new URLSearchParams();
      if (branchFilter) statsQs.set('branchId', branchFilter);
      const [res, statsRes] = await Promise.all([
        adminFetch(`/admin/school/students?${qs.toString()}`),
        adminFetch(`/admin/school/students/session-stats?${statsQs.toString()}`).catch(() => ({ data: {} })),
      ]);
      setStudents(res.data || []);
      setSessionStats(statsRes?.data || {});
      setMeta(res.meta || null);
      setSelectedIds([]);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load students');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadOptions();
  }, []);

  useEffect(() => {
    load();
  }, [page, debouncedSearch, tuitionFilter, branchFilter, yearFilter, monthFilter, gradeFilter, shiftFilter, classroomFilter]);

  const suggestedSubjects = useMemo(() => {
    if (!form.gradeId) return options.subjects;
    return options.subjects.filter((sb) =>
      (sb.gradeIds || []).some((g) => idOf(g) === form.gradeId)
    );
  }, [options.subjects, form.gradeId]);

  const handleGradeChange = (gradeId) => {
    const g = options.grades.find((item) => item._id === gradeId);
    setForm((prev) => ({
      ...prev,
      gradeId,
      gradeLevel: g ? g.name?.en || g.code : prev.gradeLevel,
      tuitionFeeUsd: !editingId && g?.defaultTuitionFeeUsd ? g.defaultTuitionFeeUsd : prev.tuitionFeeUsd,
    }));
  };

  const handleYearChange = (academicYearId) => {
    const y = options.academicYears.find((item) => item._id === academicYearId);
    setForm((prev) => ({
      ...prev,
      academicYearId,
      academicYear: y ? y.code : prev.academicYear,
    }));
  };

  const handleShiftChange = (shiftId) => {
    const sh = options.shifts.find((item) => item._id === shiftId);
    setForm((prev) => ({
      ...prev,
      shiftId,
      studyShift: sh ? sh.code : prev.studyShift,
    }));
  };

  const handleClassroomChange = (classroomId) => {
    const room = options.classrooms.find((item) => item._id === classroomId);
    setForm((prev) => ({
      ...prev,
      classroomId,
      classroom: room ? room.name?.en || room.code : '',
      gradeId: !prev.gradeId && room?.gradeId ? idOf(room.gradeId) : prev.gradeId,
      shiftId: !prev.shiftId && room?.shiftId ? idOf(room.shiftId) : prev.shiftId,
      academicYearId: !prev.academicYearId && room?.academicYearId ? idOf(room.academicYearId) : prev.academicYearId,
    }));
  };

  const toggleSubject = (subjectId) => {
    setForm((prev) => {
      const exists = prev.subjectIds.includes(subjectId);
      return {
        ...prev,
        subjectIds: exists ? prev.subjectIds.filter((id) => id !== subjectId) : [...prev.subjectIds, subjectId],
      };
    });
  };

  const applySuggestedSubjects = () => {
    const ids = suggestedSubjects.map((sb) => sb._id);
    setForm((prev) => ({ ...prev, subjectIds: [...new Set([...prev.subjectIds, ...ids])] }));
    toast.success(`Selected ${ids.length} recommended subject(s)`);
  };

  const exportCsv = () => {
    const headers = [
      'Code', 'Name (EN)', 'Name (KM)', 'Gender', 'Academic Year', 'Grade', 'Room',
      'Program', 'Shift', 'Subjects', 'Guardian', 'Phone', 'Tuition USD', 'Tuition Status', 'Enrollment',
    ];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = students.map((s) => [
      s.studentCode,
      s.fullNameEn,
      s.fullNameKm,
      s.gender,
      s.academicYearId?.code || s.academicYear || '2026-2027',
      s.gradeId?.name?.en || s.gradeLevel,
      s.classroomId?.name?.en || s.classroom || '',
      s.programTrack || 'bilingual',
      s.shiftId?.name?.en || s.studyShift || 'full_day',
      (s.subjectIds || []).map((sb) => (typeof sb === 'object' ? sb.code || sb.name?.en : sb)).join('; '),
      s.guardianName,
      s.guardianPhone,
      s.tuitionFeeUsd ?? 0,
      s.tuitionStatus,
      s.enrollmentStatus || 'active',
    ].map(esc).join(','));
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `students-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const inputCls = (invalid, extra = '') =>
    `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${extra} ${
      invalid ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
    }`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    const hasGrade = Boolean(form.gradeId || form.gradeLevel.trim());
    if (
      !form.studentCode.trim() ||
      !form.fullNameEn.trim() ||
      !form.fullNameKm.trim() ||
      !hasGrade ||
      !form.guardianName.trim() ||
      !isValidPhone(form.guardianPhone)
    ) {
      toast.error(
        form.guardianPhone.trim() && !isValidPhone(form.guardianPhone)
          ? 'Please enter a valid guardian phone number (e.g. 012 345 678)'
          : 'Please fill in all required student fields'
      );
      return;
    }
    try {
      const payload = {
        ...form,
        branchId: form.branchId || null,
        academicYearId: form.academicYearId || null,
        gradeId: form.gradeId || null,
        shiftId: form.shiftId || null,
        classroomId: form.classroomId || null,
      };
      if (editingId) {
        await adminFetch(`/admin/school/students/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success('Student record updated');
      } else {
        await adminFetch('/admin/school/students', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Student enrolled');
      }
      setForm(INITIAL);
      setEditingId(null);
      setShowErrors(false);
      load();
      loadOptions();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === students.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(students.map((s) => s._id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleBulkAssign = async (e) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    if (
      !bulkForm.academicYearId &&
      !bulkForm.gradeId &&
      !bulkForm.shiftId &&
      !bulkForm.classroomId &&
      bulkForm.subjectIds.length === 0
    ) {
      toast.error('Please choose at least one field to assign');
      return;
    }
    setBulkSaving(true);
    try {
      const res = await adminFetch('/admin/school/students/bulk-assign', {
        method: 'POST',
        body: JSON.stringify({
          studentIds: selectedIds,
          academicYearId: bulkForm.academicYearId || undefined,
          gradeId: bulkForm.gradeId || undefined,
          shiftId: bulkForm.shiftId || undefined,
          classroomId: bulkForm.classroomId || undefined,
          subjectIds: bulkForm.subjectIds.length > 0 ? bulkForm.subjectIds : undefined,
          subjectMode: bulkForm.subjectMode,
          forceCapacity: bulkForm.forceCapacity,
          note: bulkForm.note,
        }),
      });
      toast.success(res.message || `Assigned ${selectedIds.length} student(s)`);
      setBulkOpen(false);
      setBulkForm(INITIAL_BULK);
      load();
      loadOptions();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBulkSaving(false);
    }
  };

  const toggleBulkSubject = (id) => {
    setBulkForm((prev) => {
      const exists = prev.subjectIds.includes(id);
      return {
        ...prev,
        subjectIds: exists ? prev.subjectIds.filter((s) => s !== id) : [...prev.subjectIds, id],
      };
    });
  };

  return (
    <AdminShell
      title="Student Records (Private)"
      subtitle="Enroll students and assign Academic Year, Grade, Shift, Classroom & Subjects/Courses"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadCsv({
                filename: `students-${new Date().toISOString().slice(0, 10)}.csv`,
                columns: [
                  { label: 'Code', key: 'studentCode' },
                  { label: 'Full Name (EN)', key: 'fullNameEn' },
                  { label: 'Full Name (KM)', key: 'fullNameKm' },
                  { label: 'Gender', key: 'gender' },
                  { label: 'Grade', key: 'gradeLevel' },
                  { label: 'Guardian', key: 'guardianName' },
                  { label: 'Phone', key: 'guardianPhone' },
                  { label: 'Tuition Status', key: 'tuitionStatus' },
                  { label: 'Status', key: 'enrollmentStatus' },
                ],
                rows: students,
              })
            }
            disabled={students.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-700 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <Link
            href="/admin/school/academics"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <BookOpen className="w-3.5 h-3.5" /> Academics Setup
          </Link>
        </div>
      }
    >
      {/* <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
        <Lock className="w-4 h-4 shrink-0" />
        Privacy Guarantee: Student records require authenticated RBAC permission (`school.students.manage`) and have zero public endpoints.
      </div> */}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Student & Assignment' : 'Enroll Student'}</h2>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Student Code <span className="text-rose-500">*</span></label>
            <input required placeholder="e.g. STU-2026-003" value={form.studentCode} onChange={(e) => setForm({ ...form, studentCode: e.target.value })} className={inputCls(showErrors && !form.studentCode.trim())} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Full Name (English) <span className="text-rose-500">*</span></label>
            <input required placeholder="Full Name (English)" value={form.fullNameEn} onChange={(e) => setForm({ ...form, fullNameEn: e.target.value })} className={inputCls(showErrors && !form.fullNameEn.trim())} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Full Name (Khmer) <span className="text-rose-500">*</span></label>
            <input required placeholder="Full Name (Khmer)" value={form.fullNameKm} onChange={(e) => setForm({ ...form, fullNameKm: e.target.value })} className={inputCls(showErrors && !form.fullNameKm.trim(), 'font-khmer')} />
          </div>

          {/* Academic Assignment Block */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="text-[11px] font-extrabold text-[#0a2558] uppercase tracking-wider flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" /> Academic Assignment
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-600 mb-1">School Branch</label>
              <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
                <option value="">-- Select Branch --</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name?.en || b.code}{b.isMain ? ' (Main)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">Academic Year</label>
                <select value={form.academicYearId} onChange={(e) => handleYearChange(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
                  <option value="">-- Select Year --</option>
                  {options.academicYears.map((y) => (
                    <option key={y._id} value={y._id}>{y.code}{y.isCurrent ? ' (Current)' : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">Grade Level <span className="text-rose-500">*</span></label>
                <select value={form.gradeId} onChange={(e) => handleGradeChange(e.target.value)} className={inputCls(showErrors && !form.gradeId && !form.gradeLevel.trim(), 'bg-white text-xs px-2.5')}>
                  <option value="">-- Select Grade --</option>
                  {options.grades.map((g) => (
                    <option key={g._id} value={g._id}>{g.name?.en || g.code} ({g.code})</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">Shift</label>
                <select value={form.shiftId} onChange={(e) => handleShiftChange(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
                  <option value="">-- Select Shift --</option>
                  {options.shifts.map((sh) => (
                    <option key={sh._id} value={sh._id}>{sh.name?.en || sh.code}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">Classroom</label>
                <select value={form.classroomId} onChange={(e) => handleClassroomChange(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
                  <option value="">-- Select Room --</option>
                  {options.classrooms.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name?.en || r.code} ({r.studentCount || 0}/{r.capacity || 30})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-semibold text-slate-600">
                  Subjects / Courses ({form.subjectIds.length} selected)
                </label>
                {suggestedSubjects.length > 0 && form.gradeId && (
                  <button type="button" onClick={applySuggestedSubjects} className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#1d6ef5] hover:underline">
                    <Sparkles className="w-2.5 h-2.5" /> Select Grade Subjects
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 border border-slate-200 rounded-lg bg-white">
                {options.subjects.length === 0 ? (
                  <span className="text-[11px] text-slate-400">No subjects configured yet.</span>
                ) : (
                  options.subjects.map((sb) => {
                    const checked = form.subjectIds.includes(sb._id);
                    const isRecommended = form.gradeId && (sb.gradeIds || []).some((g) => idOf(g) === form.gradeId);
                    return (
                      <button
                        key={sb._id}
                        type="button"
                        onClick={() => toggleSubject(sb._id)}
                        className={`px-2 py-1 rounded-md text-[10px] font-semibold border transition cursor-pointer ${
                          checked
                            ? 'bg-[#0a2558] text-white border-[#0a2558]'
                            : isRecommended
                              ? 'bg-blue-50 text-blue-700 border-blue-200 hover:border-blue-400'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                        title={sb.name?.en}
                      >
                        {sb.code}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
              <label className="block text-[11px] font-semibold text-slate-600">Tuition (USD)</label>
              {(() => {
                const picked = options.subjects.filter((sb) => form.subjectIds.includes(sb._id));
                const monthly = picked.reduce((s, x) => s + (Number(x.monthlyFeeUsd) || 0), 0);
                const course = picked.reduce((s, x) => s + (Number(x.courseFeeUsd) || 0), 0);
                const semester = picked.reduce((s, x) => s + (Number(x.semesterFeeUsd) || 0), 0);
                if (!monthly && !course && !semester) return null;
                return (
                  <div className="flex flex-wrap gap-1">
                    {monthly > 0 && (
                      <button type="button" onClick={() => setForm({ ...form, tuitionFeeUsd: monthly })} className="px-1.5 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[9.5px] font-bold border border-emerald-200 cursor-pointer">
                        Use ${monthly}/mo
                      </button>
                    )}
                    {course > 0 && (
                      <button type="button" onClick={() => setForm({ ...form, tuitionFeeUsd: course })} className="px-1.5 py-0.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 text-[9.5px] font-bold border border-blue-200 cursor-pointer">
                        Use ${course}/course
                      </button>
                    )}
                    {semester > 0 && (
                      <button type="button" onClick={() => setForm({ ...form, tuitionFeeUsd: semester })} className="px-1.5 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[9.5px] font-bold border border-indigo-200 cursor-pointer">
                        Use ${semester}/sem
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
            <input type="number" min="0" step="0.01" placeholder="0" value={form.tuitionFeeUsd} onChange={(e) => setForm({ ...form, tuitionFeeUsd: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Guardian Name <span className="text-rose-500">*</span></label>
            <input required placeholder="Guardian Name" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} className={inputCls(showErrors && !form.guardianName.trim())} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Guardian Phone <span className="text-rose-500">*</span></label>
            <input required type="tel" inputMode="tel" maxLength={13} placeholder="e.g. 012345678" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: sanitizeCambodiaPhone(e.target.value) })} className={inputCls(showErrors && !isValidPhone(form.guardianPhone))} />
            {showErrors && !isValidPhone(form.guardianPhone) && (
              <p className="text-[11px] text-rose-600 mt-1">Valid phone number required (e.g. 012 345 678)</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
            <select value={form.tuitionStatus} onChange={(e) => setForm({ ...form, tuitionStatus: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="paid">Tuition: Paid</option>
              <option value="partial">Tuition: Partial</option>
              <option value="unpaid">Tuition: Unpaid</option>
            </select>
          </div>
          <select value={form.enrollmentStatus} onChange={(e) => setForm({ ...form, enrollmentStatus: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="active">Enrollment: Active</option>
            <option value="graduated">Enrollment: Graduated</option>
            <option value="withdrawn">Enrollment: Withdrawn</option>
          </select>
          <ImageUploadField
            label="Student Photo"
            folder="students"
            value={form.photoUrl}
            onChange={(photoUrl) => setForm({ ...form, photoUrl })}
          />
          <CambodiaAddressPicker
            label="Student Address (Cambodia MEF)"
            value={form.cambodiaAddress}
            onChange={(cambodiaAddress) => setForm({ ...form, cambodiaAddress })}
          />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Enroll Student'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); setShowErrors(false); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="mb-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search Student ID, name, grade, phone..."
                className="w-full sm:w-64 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
              />
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 shrink-0"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              <select value={yearFilter} onChange={(e) => { setYearFilter(e.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                <option value="">All Years</option>
                {options.academicYears.map((y) => (
                  <option key={y._id} value={y._id}>{y.code}</option>
                ))}
              </select>
              <select value={monthFilter} onChange={(e) => { setMonthFilter(e.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                <option value="">All Months</option>
                <option value="1">January</option>
                <option value="2">February</option>
                <option value="3">March</option>
                <option value="4">April</option>
                <option value="5">May</option>
                <option value="6">June</option>
                <option value="7">July</option>
                <option value="8">August</option>
                <option value="9">September</option>
                <option value="10">October</option>
                <option value="11">November</option>
                <option value="12">December</option>
              </select>
              <select value={gradeFilter} onChange={(e) => { setGradeFilter(e.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                <option value="">All Grades</option>
                {options.grades.map((g) => (
                  <option key={g._id} value={g._id}>{g.name?.en || g.code}</option>
                ))}
              </select>
              <select value={shiftFilter} onChange={(e) => { setShiftFilter(e.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                <option value="">All Shifts</option>
                {options.shifts.map((sh) => (
                  <option key={sh._id} value={sh._id}>{sh.name?.en || sh.code}</option>
                ))}
              </select>
              <select value={classroomFilter} onChange={(e) => { setClassroomFilter(e.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                <option value="">All Rooms</option>
                {options.classrooms.map((r) => (
                  <option key={r._id} value={r._id}>{r.name?.en || r.code}</option>
                ))}
              </select>
              <select value={tuitionFilter} onChange={(e) => { setTuitionFilter(e.target.value); setPage(1); }} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                <option value="">All Tuition</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
                <option value="unpaid">Unpaid</option>
              </select>
            </div>
            {/* Session Alert Legend & Filter */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-emerald-800">
                  <span className="w-3 h-3 rounded bg-emerald-200 border border-emerald-400" />
                  Last 2 Sessions (Green)
                </span>
                <span className="inline-flex items-center gap-1.5 text-rose-800">
                  <span className="w-3 h-3 rounded bg-rose-200 border border-rose-400" />
                  Completed Sessions (Red)
                </span>
              </div>
              <select
                value={sessionFilter}
                onChange={(e) => setSessionFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
              >
                <option value="">All Sessions</option>
                <option value="warning_green">Last 2 Sessions (Green)</option>
                <option value="completed_red">Completed (Red)</option>
              </select>
            </div>
          </div>

          {selectedIds.length > 0 && (
            <div className="mb-3 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-blue-900">
                {selectedIds.length} student(s) selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold transition"
                >
                  <Users className="w-3.5 h-3.5" /> Bulk Assign
                </button>
                <button type="button" onClick={() => setSelectedIds([])} className="text-xs font-semibold text-blue-700 hover:underline">
                  Clear
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[780px] text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wide font-bold text-slate-500">
                  <th className="py-3 px-2.5 w-10 text-center">
                    <button type="button" onClick={toggleSelectAll} className="text-slate-500 hover:text-slate-800 align-middle">
                      {students.length > 0 && selectedIds.length === students.length ? (
                        <CheckSquare className="w-4 h-4 text-[#0a2558]" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-3 min-w-[180px]">Student</th>
                  <th className="py-3 px-3 min-w-[220px]">Assignment</th>
                  <th className="py-3 px-3 min-w-[140px]">Guardian</th>
                  <th className="py-3 px-3 whitespace-nowrap">Status</th>
                  <th className="py-3 px-3 text-right w-36 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loadingList ? (
                  <tr>
                    <td colSpan={6} className="p-4"><LoadingSkeleton rows={5} /></td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-4"><EmptyState title="No students found" message="Try adjusting your filters or enroll a student." /></td>
                  </tr>
                ) : (
                  students
                    .filter((s) => {
                      if (!sessionFilter) return true;
                      const st = sessionStats[s._id];
                      return st?.alertStatus === sessionFilter;
                    })
                    .map((s) => {
                    const isSelected = selectedIds.includes(s._id);
                    const gradeLabel = s.gradeId?.name?.en || s.gradeLevel || '—';
                    const roomLabel = s.classroomId?.name?.en || s.classroom || '';
                    const shiftLabel = s.shiftId?.name?.en || (s.studyShift || '').replace(/_/g, ' ') || '—';
                    const yearLabel = s.academicYearId?.code || s.academicYear || '';
                    const subjectCount = (s.subjectIds || []).length;
                    const sStat = sessionStats[s._id] || { totalSessions: 0, usedSessions: 0, remainingSessions: null, alertStatus: 'normal' };
                    const historyCount = (s.courseHistory || []).length;
                    const rowColor =
                      sStat.alertStatus === 'completed_red'
                        ? 'bg-rose-50 hover:bg-rose-100/80'
                        : sStat.alertStatus === 'warning_green'
                        ? 'bg-emerald-50 hover:bg-emerald-100/80'
                        : isSelected
                        ? 'bg-blue-50/40 hover:bg-slate-50/70'
                        : 'hover:bg-slate-50/70';

                    return (
                      <tr key={s._id} className={`virtual-row transition ${rowColor}`}>
                        <td className="py-3 px-3 text-center">
                          <button type="button" onClick={() => toggleSelectOne(s._id)} className="text-slate-500 hover:text-slate-800 align-middle">
                            {isSelected ? <CheckSquare className="w-4 h-4 text-[#0a2558]" /> : <Square className="w-4 h-4" />}
                          </button>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-3">
                            {s.photoUrl ? (
                              <img
                                src={resolveMediaUrl(s.photoUrl)}
                                alt={s.fullNameEn || 'Student'}
                                loading="lazy"
                                decoding="async"
                                className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-blue-50 text-[#0a2558] border border-blue-100 flex items-center justify-center text-xs font-extrabold shrink-0">
                                {(s.fullNameEn || 'S').charAt(0)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-xs text-slate-900 truncate">{s.fullNameEn}</div>
                              <div className="text-[11px] text-slate-500 font-khmer truncate">{s.fullNameKm}</div>
                              <div className="mt-0.5 inline-block font-mono text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                {s.studentCode}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs align-middle">
                          <div className="font-semibold text-slate-800 leading-snug">
                            {gradeLabel}
                            {roomLabel && <span className="font-normal text-slate-500"> · {roomLabel}</span>}
                          </div>
                          <div className="text-[11px] text-slate-500 capitalize mt-0.5">
                            {shiftLabel}{yearLabel ? ` • ${yearLabel}` : ''}
                          </div>
                          {(s.branchId?.name?.en || subjectCount > 0 || sStat.totalSessions > 0) && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1">
                              {s.branchId?.name?.en && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-semibold whitespace-nowrap">
                                  {s.branchId.name.en}
                                </span>
                              )}
                              {subjectCount > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-[#0a2558] text-[10px] font-semibold whitespace-nowrap">
                                  <BookOpen className="w-2.5 h-2.5 shrink-0" /> {subjectCount} subject{subjectCount > 1 ? 's' : ''}
                                </span>
                              )}
                              {sStat.totalSessions > 0 && (
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap ${
                                    sStat.alertStatus === 'completed_red'
                                      ? 'bg-rose-200/80 text-rose-900'
                                      : sStat.alertStatus === 'warning_green'
                                      ? 'bg-emerald-200/80 text-emerald-900'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                  title={`Used ${sStat.usedSessions} of ${sStat.totalSessions} sessions`}
                                >
                                  {sStat.alertStatus === 'completed_red'
                                    ? `Completed (${sStat.usedSessions}/${sStat.totalSessions})`
                                    : `${sStat.remainingSessions} left (${sStat.usedSessions}/${sStat.totalSessions})`}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs align-middle">
                          <div className="font-semibold text-slate-800 whitespace-nowrap">{s.guardianName}</div>
                          <div className="text-[11px] text-slate-500 font-mono whitespace-nowrap">{s.guardianPhone}</div>
                          {formatCambodiaAddress(s.cambodiaAddress, 'en') && (
                            <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[160px]" title={formatCambodiaAddress(s.cambodiaAddress, 'en')}>
                              {formatCambodiaAddress(s.cambodiaAddress, 'en')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 align-middle whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <StatusBadge status={s.tuitionStatus} />
                            <StatusBadge status={s.enrollmentStatus || 'active'} />
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right align-middle whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              title="View 360° Student Profile"
                              onClick={() => setOverviewStudentId(s._id)}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 transition cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {s.boundDeviceId && (
                              <button
                                type="button"
                                title={`Reset Bound Device (${s.boundDeviceLabel || 'Registered phone'})`}
                                onClick={async () => {
                                  try {
                                    await adminFetch(`/admin/school/students/${s._id}/reset-device`, { method: 'POST' });
                                    toast.success(`Device reset for ${s.fullNameEn}`);
                                    load();
                                  } catch (err) {
                                    toast.error(err.message);
                                  }
                                }}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700 transition cursor-pointer"
                              >
                                <Smartphone className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Assign New Course (archives old course to history)"
                              onClick={() => {
                                setNewCourseTarget(s);
                                setNewCourseForm({
                                  subjectIds: [],
                                  gradeId: idOf(s.gradeId),
                                  classroomId: idOf(s.classroomId),
                                  startDate: new Date().toISOString().slice(0, 10),
                                  note: '',
                                });
                              }}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-white hover:bg-emerald-50 text-emerald-700 transition cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title={`Course History (${historyCount})`}
                              onClick={() => setHistoryTarget(s)}
                              className="relative w-8 h-8 inline-flex items-center justify-center rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-[#0a2558] transition cursor-pointer"
                            >
                              <History className="w-3.5 h-3.5" />
                              {historyCount > 0 && (
                                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#0a2558] text-white text-[9px] font-bold flex items-center justify-center">
                                  {historyCount}
                                </span>
                              )}
                            </button>
                            <button
                              type="button"
                              title="Edit student"
                              onClick={() => {
                                setEditingId(s._id);
                                setShowErrors(false);
                                setForm({
                                  studentCode: s.studentCode || '',
                                  fullNameKm: s.fullNameKm || '',
                                  fullNameEn: s.fullNameEn || '',
                                  gradeLevel: s.gradeId?.name?.en || s.gradeLevel || '',
                                  academicYear: s.academicYearId?.code || s.academicYear || '',
                                  programTrack: s.programTrack || 'bilingual',
                                  studyShift: s.shiftId?.code || s.studyShift || '',
                                  classroom: s.classroomId?.name?.en || s.classroom || '',
                                  branchId: idOf(s.branchId),
                                  academicYearId: idOf(s.academicYearId),
                                  gradeId: idOf(s.gradeId),
                                  shiftId: idOf(s.shiftId),
                                  classroomId: idOf(s.classroomId),
                                  subjectIds: (s.subjectIds || []).map(idOf).filter(Boolean),
                                  tuitionFeeUsd: s.tuitionFeeUsd ?? 0,
                                  cambodiaAddress: s.cambodiaAddress || INITIAL.cambodiaAddress,
                                  guardianName: s.guardianName || '',
                                  guardianPhone: s.guardianPhone || '',
                                  tuitionStatus: s.tuitionStatus || 'paid',
                                  enrollmentStatus: s.enrollmentStatus || 'active',
                                  gender: s.gender || 'female',
                                  photoUrl: s.photoUrl || '',
                                });
                              }}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition"
                            >
                              <SquarePen className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Delete student"
                              onClick={() => setDeleteTarget(s)}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <ErrorBanner message={errorMsg} onRetry={load} />
          <PaginationBar meta={meta} onPageChange={setPage} />
        </div>
      </div>

      {/* Bulk Assign Modal */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setBulkOpen(false)}>
          <form onSubmit={handleBulkAssign} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Bulk Assign Academics</h3>
                <p className="text-xs text-slate-500">Assign {selectedIds.length} selected student(s)</p>
              </div>
              <button type="button" onClick={() => setBulkOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Academic Year</label>
                  <select value={bulkForm.academicYearId} onChange={(e) => setBulkForm({ ...bulkForm, academicYearId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs">
                    <option value="">-- Keep unchanged --</option>
                    {options.academicYears.map((y) => (
                      <option key={y._id} value={y._id}>{y.code}{y.isCurrent ? ' ★' : ''}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Grade Level</label>
                  <select value={bulkForm.gradeId} onChange={(e) => setBulkForm({ ...bulkForm, gradeId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs">
                    <option value="">-- Keep unchanged --</option>
                    {options.grades.map((g) => (
                      <option key={g._id} value={g._id}>{g.name?.en || g.code}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Shift</label>
                  <select value={bulkForm.shiftId} onChange={(e) => setBulkForm({ ...bulkForm, shiftId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs">
                    <option value="">-- Keep unchanged --</option>
                    {options.shifts.map((sh) => (
                      <option key={sh._id} value={sh._id}>{sh.name?.en || sh.code}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Classroom</label>
                  <select value={bulkForm.classroomId} onChange={(e) => setBulkForm({ ...bulkForm, classroomId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs">
                    <option value="">-- Keep unchanged --</option>
                    {options.classrooms.map((r) => (
                      <option key={r._id} value={r._id}>{r.name?.en || r.code} ({r.studentCount || 0}/{r.capacity || 30})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-600">Subjects / Courses</label>
                  <select value={bulkForm.subjectMode} onChange={(e) => setBulkForm({ ...bulkForm, subjectMode: e.target.value })} className="rounded border border-slate-300 px-2 py-0.5 text-[10px] font-semibold">
                    <option value="replace">Replace existing</option>
                    <option value="add">Add to existing</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 border border-slate-200 rounded-lg bg-slate-50">
                  {options.subjects.map((sb) => {
                    const checked = bulkForm.subjectIds.includes(sb._id);
                    return (
                      <button key={sb._id} type="button" onClick={() => toggleBulkSubject(sb._id)} className={`px-2 py-1 rounded text-[10px] font-semibold border cursor-pointer ${checked ? 'bg-[#0a2558] text-white border-[#0a2558]' : 'bg-white text-slate-700 border-slate-300'}`}>
                        {sb.code}
                      </button>
                    );
                  })}
                </div>
              </div>
              <input placeholder="Assignment note (optional, e.g. Promoted to 2026-2027)" value={bulkForm.note} onChange={(e) => setBulkForm({ ...bulkForm, note: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input type="checkbox" checked={bulkForm.forceCapacity} onChange={(e) => setBulkForm({ ...bulkForm, forceCapacity: e.target.checked })} />
                Override classroom capacity limit if full
              </label>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button type="button" onClick={() => setBulkOpen(false)} className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={bulkSaving} className="px-4 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold disabled:opacity-60">
                {bulkSaving ? 'Assigning...' : `Assign ${selectedIds.length} Student(s)`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Assign New Course / Subject Modal (archives old course to history) */}
      {newCourseTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (newCourseForm.subjectIds.length === 0) {
                toast.error('Please select at least one new subject/course');
                return;
              }
              setNewCourseSaving(true);
              try {
                await adminFetch(`/admin/school/students/${newCourseTarget._id}/new-course`, {
                  method: 'POST',
                  body: JSON.stringify(newCourseForm),
                });
                toast.success('New course assigned & old course archived to history!');
                setNewCourseTarget(null);
                load();
              } catch (err) {
                toast.error(err.message);
              } finally {
                setNewCourseSaving(false);
              }
            }}
            className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#0a2558]">Assign New Course / Subject</h3>
                <p className="text-[11px] text-slate-500">{newCourseTarget.fullNameEn} ({newCourseTarget.studentCode})</p>
              </div>
              <button type="button" onClick={() => setNewCourseTarget(null)} className="p-1 rounded hover:bg-slate-100">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
              <div className="font-bold text-amber-900">Old Course (will be saved to History)</div>
              <div className="text-amber-800">
                {(newCourseTarget.subjectIds || []).length > 0
                  ? newCourseTarget.subjectIds.map((sb) => sb?.code || sb?.name?.en || sb).join(', ')
                  : 'No assigned subjects'}
                {sessionStats[newCourseTarget._id]?.totalSessions > 0
                  ? ` • ${sessionStats[newCourseTarget._id].usedSessions}/${sessionStats[newCourseTarget._id].totalSessions} sessions used`
                  : ''}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                Select New Subject(s) / Course(s) * ({newCourseForm.subjectIds.length} selected)
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2.5 border border-slate-200 rounded-xl bg-slate-50/50">
                {options.subjects.map((sb) => {
                  const checked = newCourseForm.subjectIds.includes(sb._id);
                  return (
                    <button
                      key={sb._id}
                      type="button"
                      onClick={() => {
                        setNewCourseForm((prev) => ({
                          ...prev,
                          subjectIds: checked
                            ? prev.subjectIds.filter((id) => id !== sb._id)
                            : [...prev.subjectIds, sb._id],
                        }));
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                        checked
                          ? 'bg-[#0a2558] text-white border-[#0a2558]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {sb.name?.en || sb.code} ({sb.totalSessions || 0} sessions)
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Start Date (resets sessions)</label>
                <input
                  type="date"
                  value={newCourseForm.startDate}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, startDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Classroom (Optional)</label>
                <select
                  value={newCourseForm.classroomId}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, classroomId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">Keep current</option>
                  {options.classrooms.map((r) => (
                    <option key={r._id} value={r._id}>{r.name?.en || r.code}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Note (Optional)</label>
              <input
                value={newCourseForm.note}
                onChange={(e) => setNewCourseForm({ ...newCourseForm, note: e.target.value })}
                placeholder="e.g. Completed Level 1, promoted to Level 2"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setNewCourseTarget(null)} className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={newCourseSaving} className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-60">
                {newCourseSaving ? 'Saving...' : 'Archive Old & Start New Course'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Course History Modal */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#0a2558]">Course &amp; Subject History</h3>
                <p className="text-[11px] text-slate-500">{historyTarget.fullNameEn} ({historyTarget.studentCode})</p>
              </div>
              <button type="button" onClick={() => setHistoryTarget(null)} className="p-1 rounded hover:bg-slate-100">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            {(historyTarget.courseHistory || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No previous courses archived yet.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {[...(historyTarget.courseHistory || [])].reverse().map((h, i) => (
                  <div key={i} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0a2558]">
                        {(h.subjects || []).map((sb) => sb.nameEn || sb.code).join(', ') || 'Previous Course'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold">
                        {h.usedSessions || 0} / {h.totalSessions || 0} sessions
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {h.gradeLabel ? `${h.gradeLabel} • ` : ''}
                      {h.startedAt ? `${h.startedAt} → ` : 'Ended '}{h.endedAt || String(h.archivedAt || '').slice(0, 10)}
                    </div>
                    {h.note && <div className="text-[11px] text-slate-700 italic">{h.note}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <StudentOverviewDrawer
        studentId={overviewStudentId}
        onClose={() => setOverviewStudentId(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Student Record"
        message={`Delete student "${deleteTarget?.fullNameEn}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/school/students/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('Student record deleted');
          setDeleteTarget(null);
          load();
          loadOptions();
        }}
      />
    </AdminShell>
  );
}
