'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  CalendarRange,
  Clock,
  Layers,
  BookOpen,
  DoorOpen,
  Plus,
  SquarePen,
  Trash2,
  Star,
  Users,
  X,
  ArrowRight,
  GraduationCap,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  StatusBadge,
  ConfirmModal,
  LoadingSkeleton,
  ErrorBanner,
  EmptyState,
} from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const TABS = [
  { id: 'years', label: 'Academic Years', icon: CalendarRange },
  { id: 'shifts', label: 'Shifts', icon: Clock },
  { id: 'grades', label: 'Grades', icon: Layers },
  { id: 'subjects', label: 'Subjects / Courses', icon: BookOpen },
  { id: 'classrooms', label: 'Classrooms', icon: DoorOpen },
];

const INITIAL_YEAR = {
  code: '',
  name: { en: '', km: '' },
  startDate: '',
  endDate: '',
  status: 'upcoming',
  isCurrent: false,
  description: { en: '', km: '' },
  isActive: true,
};

const INITIAL_SHIFT = {
  code: '',
  name: { en: '', km: '' },
  startTime: '07:30',
  endTime: '11:30',
  order: 1,
  description: { en: '', km: '' },
  isActive: true,
};

const INITIAL_GRADE = {
  code: '',
  name: { en: '', km: '' },
  stage: 'primary',
  order: 1,
  defaultTuitionFeeUsd: 0,
  description: { en: '', km: '' },
  isActive: true,
};

const INITIAL_SUBJECT = {
  code: '',
  name: { en: '', km: '' },
  type: 'core',
  hoursPerWeek: 2,
  totalSessions: 0,
  monthlyFeeUsd: 0,
  courseFeeUsd: 0,
  semesterFeeUsd: 0,
  registrationFeeUsd: 0,
  gradeIds: [],
  defaultTeacherId: '',
  description: { en: '', km: '' },
  isActive: true,
};

const INITIAL_CLASSROOM = {
  code: '',
  name: { en: '', km: '' },
  roomNumber: '',
  building: '',
  floor: '',
  capacity: 30,
  roomType: 'standard',
  academicYearId: '',
  gradeId: '',
  shiftId: '',
  homeroomTeacherId: '',
  description: { en: '', km: '' },
  isActive: true,
};

const STAGE_LABELS = {
  kindergarten: 'Kindergarten',
  primary: 'Primary',
  secondary: 'Secondary',
  high_school: 'High School',
  tech_track: 'Tech Track',
};

const SUBJECT_TYPE_LABELS = {
  core: 'Core Subject',
  elective: 'Elective',
  tech_course: 'Tech Course',
  language: 'Language',
  activity: 'Activity',
};

const ROOM_TYPE_LABELS = {
  standard: 'Standard Room',
  science_lab: 'Science Lab',
  robotics_lab: 'Robotics Lab',
  computer_lab: 'Computer Lab',
  library: 'Library',
  other: 'Other',
};

function fmtDateInput(val) {
  if (!val) return '';
  return String(val).slice(0, 10);
}

export default function AcademicsSetupPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('years');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [overview, setOverview] = useState(null);
  const [years, setYears] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [grades, setGrades] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [teachers, setTeachers] = useState([]);

  const [stageFilter, setStageFilter] = useState('');
  const [subjectTypeFilter, setSubjectTypeFilter] = useState('');
  const [roomTypeFilter, setRoomTypeFilter] = useState('');

  const [yearForm, setYearForm] = useState(INITIAL_YEAR);
  const [shiftForm, setShiftForm] = useState(INITIAL_SHIFT);
  const [gradeForm, setGradeForm] = useState(INITIAL_GRADE);
  const [subjectForm, setSubjectForm] = useState(INITIAL_SUBJECT);
  const [roomForm, setRoomForm] = useState(INITIAL_CLASSROOM);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [rosterOpen, setRosterOpen] = useState(false);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [rosterData, setRosterData] = useState({ classroom: null, students: [] });

  const loadAll = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [ovRes, yRes, shRes, gRes, sbRes, cRes, optRes] = await Promise.all([
        adminFetch('/admin/school/academics/overview'),
        adminFetch('/admin/school/academic-years?limit=100'),
        adminFetch('/admin/school/shifts?limit=100'),
        adminFetch('/admin/school/grades?limit=100'),
        adminFetch('/admin/school/subjects?limit=200'),
        adminFetch('/admin/school/classrooms?limit=200'),
        adminFetch('/admin/school/academics/options'),
      ]);
      setOverview(ovRes.data || null);
      setYears(yRes.data || []);
      setShifts(shRes.data || []);
      setGrades(gRes.data || []);
      setSubjects(sbRes.data || []);
      setClassrooms(cRes.data || []);
      setTeachers(optRes.data?.teachers || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load academic setup data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const resetFormForTab = (tab = activeTab) => {
    setEditingId(null);
    setShowErrors(false);
    if (tab === 'years') setYearForm(INITIAL_YEAR);
    if (tab === 'shifts') setShiftForm(INITIAL_SHIFT);
    if (tab === 'grades') setGradeForm(INITIAL_GRADE);
    if (tab === 'subjects') setSubjectForm(INITIAL_SUBJECT);
    if (tab === 'classrooms') setRoomForm(INITIAL_CLASSROOM);
  };

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    resetFormForTab(tabId);
  };

  const inputCls = (invalid, extra = '') =>
    `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${extra} ${
      invalid ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
    }`;

  const submitYear = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!yearForm.code.trim() || !yearForm.name.en.trim() || !yearForm.name.km.trim()) {
      toast.error('Please fill in required Academic Year fields');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...yearForm,
        startDate: yearForm.startDate || null,
        endDate: yearForm.endDate || null,
      };
      if (editingId) {
        await adminFetch(`/admin/school/academic-years/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success('Academic year updated');
      } else {
        await adminFetch('/admin/school/academic-years', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Academic year created');
      }
      resetFormForTab('years');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const submitShift = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!shiftForm.code.trim() || !shiftForm.name.en.trim() || !shiftForm.name.km.trim()) {
      toast.error('Please fill in required Shift fields');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await adminFetch(`/admin/school/shifts/${editingId}`, { method: 'PUT', body: JSON.stringify(shiftForm) });
        toast.success('Shift updated');
      } else {
        await adminFetch('/admin/school/shifts', { method: 'POST', body: JSON.stringify(shiftForm) });
        toast.success('Shift created');
      }
      resetFormForTab('shifts');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const submitGrade = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!gradeForm.code.trim() || !gradeForm.name.en.trim() || !gradeForm.name.km.trim()) {
      toast.error('Please fill in required Grade fields');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await adminFetch(`/admin/school/grades/${editingId}`, { method: 'PUT', body: JSON.stringify(gradeForm) });
        toast.success('Grade updated');
      } else {
        await adminFetch('/admin/school/grades', { method: 'POST', body: JSON.stringify(gradeForm) });
        toast.success('Grade created');
      }
      resetFormForTab('grades');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const submitSubject = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!subjectForm.code.trim() || !subjectForm.name.en.trim() || !subjectForm.name.km.trim()) {
      toast.error('Please fill in required Subject / Course fields');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await adminFetch(`/admin/school/subjects/${editingId}`, { method: 'PUT', body: JSON.stringify(subjectForm) });
        toast.success('Subject updated');
      } else {
        await adminFetch('/admin/school/subjects', { method: 'POST', body: JSON.stringify(subjectForm) });
        toast.success('Subject created');
      }
      resetFormForTab('subjects');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const submitClassroom = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!roomForm.code.trim() || !roomForm.name.en.trim() || !roomForm.name.km.trim()) {
      toast.error('Please fill in required Classroom fields');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await adminFetch(`/admin/school/classrooms/${editingId}`, { method: 'PUT', body: JSON.stringify(roomForm) });
        toast.success('Classroom updated');
      } else {
        await adminFetch('/admin/school/classrooms', { method: 'POST', body: JSON.stringify(roomForm) });
        toast.success('Classroom created');
      }
      resetFormForTab('classrooms');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSetCurrentYear = async (id) => {
    try {
      await adminFetch(`/admin/school/academic-years/${id}/set-current`, { method: 'PATCH' });
      toast.success('Current academic year updated');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleActive = async (endpoint, item) => {
    try {
      await adminFetch(`${endpoint}/${item._id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      toast.success(item.isActive ? 'Hidden / deactivated' : 'Activated');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openRoster = async (room) => {
    setRosterOpen(true);
    setRosterLoading(true);
    setRosterData({ classroom: room, students: [] });
    try {
      const res = await adminFetch(`/admin/school/classrooms/${room._id}/students`);
      setRosterData(res.data || { classroom: room, students: [] });
    } catch (err) {
      toast.error(err.message || 'Failed to load classroom roster');
    } finally {
      setRosterLoading(false);
    }
  };

  const filteredGrades = useMemo(
    () => (stageFilter ? grades.filter((g) => g.stage === stageFilter) : grades),
    [grades, stageFilter]
  );

  const filteredSubjects = useMemo(
    () => (subjectTypeFilter ? subjects.filter((s) => s.type === subjectTypeFilter) : subjects),
    [subjects, subjectTypeFilter]
  );

  const filteredRooms = useMemo(
    () => (roomTypeFilter ? classrooms.filter((r) => r.roomType === roomTypeFilter) : classrooms),
    [classrooms, roomTypeFilter]
  );

  const toggleGradeInSubject = (id) => {
    setSubjectForm((prev) => {
      const exists = prev.gradeIds.includes(id);
      return {
        ...prev,
        gradeIds: exists ? prev.gradeIds.filter((g) => g !== id) : [...prev.gradeIds, id],
      };
    });
  };

  const quickToggleSubjectGrade = async (subject, gradeId) => {
    const validGradeIds = new Set(grades.map((g) => g._id));
    const currentIds = (subject.gradeIds || [])
      .map((g) => (typeof g === 'object' && g ? g._id : g))
      .filter((id) => id && validGradeIds.has(id));
    const exists = currentIds.includes(gradeId);
    const nextIds = exists ? currentIds.filter((id) => id !== gradeId) : [...currentIds, gradeId];
    try {
      await adminFetch(`/admin/school/subjects/${subject._id}`, {
        method: 'PUT',
        body: JSON.stringify({ gradeIds: nextIds }),
      });
      setSubjects((prev) =>
        prev.map((item) =>
          item._id === subject._id
            ? { ...item, gradeIds: nextIds.map((id) => grades.find((g) => g._id === id)).filter(Boolean) }
            : item
        )
      );
      toast.success(exists ? 'Grade removed from subject' : 'Grade assigned to subject');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const kpiCards = [
    { label: 'Academic Years', value: overview?.academicYears ?? years.length, icon: CalendarRange, color: 'bg-blue-50 text-blue-700' },
    { label: 'Shifts', value: overview?.shifts ?? shifts.length, icon: Clock, color: 'bg-amber-50 text-amber-700' },
    { label: 'Grades', value: overview?.grades ?? grades.length, icon: Layers, color: 'bg-indigo-50 text-indigo-700' },
    { label: 'Subjects / Courses', value: overview?.subjects ?? subjects.length, icon: BookOpen, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Classrooms', value: overview?.classrooms ?? classrooms.length, icon: DoorOpen, color: 'bg-purple-50 text-purple-700' },
    {
      label: 'Assigned Students',
      value: `${overview?.assignedStudents ?? 0} / ${overview?.totalStudents ?? 0}`,
      icon: GraduationCap,
      color: 'bg-rose-50 text-rose-700',
    },
  ];

  return (
    <AdminShell
      title="Academics Setup"
      subtitle="Manage Academic Years, Shifts, Grades, Subjects / Courses, and Classrooms"
      actions={
        <Link
          href="/admin/school/students"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-semibold transition"
        >
          <GraduationCap className="w-4 h-4" /> Assign to Students <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={loadAll} />

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${c.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-lg font-extrabold text-slate-900 leading-tight truncate">{c.value}</div>
                <div className="text-[11px] text-slate-500 truncate">{c.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 mb-5 bg-white p-1.5 rounded-xl border border-slate-200 w-fit">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                active ? 'bg-[#0a2558] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <LoadingSkeleton rows={6} />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT: Form Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 h-fit">
            {activeTab === 'years' && (
              <form noValidate onSubmit={submitYear} className="space-y-3">
                <h2 className="text-sm font-bold">{editingId ? 'Edit Academic Year' : 'New Academic Year'}</h2>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Year Code <span className="text-rose-500">*</span></label>
                  <input placeholder="e.g. 2026-2027" value={yearForm.code} onChange={(e) => setYearForm({ ...yearForm, code: e.target.value })} className={inputCls(showErrors && !yearForm.code.trim())} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (EN) <span className="text-rose-500">*</span></label>
                  <input placeholder="Academic Year 2026–2027" value={yearForm.name.en} onChange={(e) => setYearForm({ ...yearForm, name: { ...yearForm.name, en: e.target.value } })} className={inputCls(showErrors && !yearForm.name.en.trim())} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (KM) <span className="text-rose-500">*</span></label>
                  <input placeholder="ឆ្នាំសិក្សា ២០២៦–២០២៧" value={yearForm.name.km} onChange={(e) => setYearForm({ ...yearForm, name: { ...yearForm.name, km: e.target.value } })} className={inputCls(showErrors && !yearForm.name.km.trim(), 'font-khmer')} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Start Date</label>
                    <input type="date" value={yearForm.startDate} onChange={(e) => setYearForm({ ...yearForm, startDate: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">End Date</label>
                    <input type="date" value={yearForm.endDate} onChange={(e) => setYearForm({ ...yearForm, endDate: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                </div>
                <select value={yearForm.status} onChange={(e) => setYearForm({ ...yearForm, status: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  <option value="upcoming">Status: Upcoming</option>
                  <option value="active">Status: Active</option>
                  <option value="completed">Status: Completed</option>
                </select>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={yearForm.isCurrent} onChange={(e) => setYearForm({ ...yearForm, isCurrent: e.target.checked })} />
                  Set as current academic year
                </label>
                <div className="flex gap-2 pt-1">
                  <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60">
                    <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Add Year'}
                  </button>
                  {editingId && (
                    <button type="button" onClick={() => resetFormForTab('years')} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">Cancel</button>
                  )}
                </div>
              </form>
            )}

            {activeTab === 'shifts' && (
              <form noValidate onSubmit={submitShift} className="space-y-3">
                <h2 className="text-sm font-bold">{editingId ? 'Edit Study Shift' : 'New Study Shift'}</h2>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Shift Code <span className="text-rose-500">*</span></label>
                  <input placeholder="e.g. morning" value={shiftForm.code} onChange={(e) => setShiftForm({ ...shiftForm, code: e.target.value })} className={inputCls(showErrors && !shiftForm.code.trim())} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (EN) <span className="text-rose-500">*</span></label>
                  <input placeholder="Morning Shift" value={shiftForm.name.en} onChange={(e) => setShiftForm({ ...shiftForm, name: { ...shiftForm.name, en: e.target.value } })} className={inputCls(showErrors && !shiftForm.name.en.trim())} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (KM) <span className="text-rose-500">*</span></label>
                  <input placeholder="វេនព្រឹក" value={shiftForm.name.km} onChange={(e) => setShiftForm({ ...shiftForm, name: { ...shiftForm.name, km: e.target.value } })} className={inputCls(showErrors && !shiftForm.name.km.trim(), 'font-khmer')} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Start Time</label>
                    <input type="time" value={shiftForm.startTime} onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">End Time</label>
                    <input type="time" value={shiftForm.endTime} onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sort Order</label>
                  <input type="number" value={shiftForm.order} onChange={(e) => setShiftForm({ ...shiftForm, order: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="flex gap-2 pt-1">
                  <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60">
                    <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Add Shift'}
                  </button>
                  {editingId && (
                    <button type="button" onClick={() => resetFormForTab('shifts')} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">Cancel</button>
                  )}
                </div>
              </form>
            )}

            {activeTab === 'grades' && (
              <form noValidate onSubmit={submitGrade} className="space-y-3">
                <h2 className="text-sm font-bold">{editingId ? 'Edit Grade Level' : 'New Grade Level'}</h2>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Code <span className="text-rose-500">*</span></label>
                    <input placeholder="e.g. G1" value={gradeForm.code} onChange={(e) => setGradeForm({ ...gradeForm, code: e.target.value })} className={inputCls(showErrors && !gradeForm.code.trim())} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Order</label>
                    <input type="number" value={gradeForm.order} onChange={(e) => setGradeForm({ ...gradeForm, order: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (EN) <span className="text-rose-500">*</span></label>
                  <input placeholder="Grade 1" value={gradeForm.name.en} onChange={(e) => setGradeForm({ ...gradeForm, name: { ...gradeForm.name, en: e.target.value } })} className={inputCls(showErrors && !gradeForm.name.en.trim())} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (KM) <span className="text-rose-500">*</span></label>
                  <input placeholder="ថ្នាក់ទី ១" value={gradeForm.name.km} onChange={(e) => setGradeForm({ ...gradeForm, name: { ...gradeForm.name, km: e.target.value } })} className={inputCls(showErrors && !gradeForm.name.km.trim(), 'font-khmer')} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Stage</label>
                    <select value={gradeForm.stage} onChange={(e) => setGradeForm({ ...gradeForm, stage: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                      {Object.entries(STAGE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Tuition ($)</label>
                    <input type="number" min="0" value={gradeForm.defaultTuitionFeeUsd} onChange={(e) => setGradeForm({ ...gradeForm, defaultTuitionFeeUsd: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60">
                    <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Add Grade'}
                  </button>
                  {editingId && (
                    <button type="button" onClick={() => resetFormForTab('grades')} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">Cancel</button>
                  )}
                </div>
              </form>
            )}

            {activeTab === 'subjects' && (
              <form noValidate onSubmit={submitSubject} className="space-y-3">
                <h2 className="text-sm font-bold">{editingId ? 'Edit Subject / Course' : 'New Subject / Course'}</h2>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Code <span className="text-rose-500">*</span></label>
                  <input placeholder="e.g. ROB-101" value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })} className={inputCls(showErrors && !subjectForm.code.trim())} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Hours / Week</label>
                    <input type="number" min="0" value={subjectForm.hoursPerWeek} onChange={(e) => setSubjectForm({ ...subjectForm, hoursPerWeek: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Total Sessions</label>
                    <input type="number" min="0" placeholder="e.g. 30" value={subjectForm.totalSessions} onChange={(e) => setSubjectForm({ ...subjectForm, totalSessions: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-2">
                  <div className="text-[11px] font-bold text-emerald-800">Course / Subject Pricing (USD)</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Monthly Fee ($)</label>
                      <input type="number" min="0" step="0.01" value={subjectForm.monthlyFeeUsd} onChange={(e) => setSubjectForm({ ...subjectForm, monthlyFeeUsd: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Course Fee ($)</label>
                      <input type="number" min="0" step="0.01" value={subjectForm.courseFeeUsd} onChange={(e) => setSubjectForm({ ...subjectForm, courseFeeUsd: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Semester Fee ($)</label>
                      <input type="number" min="0" step="0.01" value={subjectForm.semesterFeeUsd} onChange={(e) => setSubjectForm({ ...subjectForm, semesterFeeUsd: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Reg. Fee ($)</label>
                      <input type="number" min="0" step="0.01" value={subjectForm.registrationFeeUsd} onChange={(e) => setSubjectForm({ ...subjectForm, registrationFeeUsd: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (EN) <span className="text-rose-500">*</span></label>
                  <input placeholder="Robotics Foundation" value={subjectForm.name.en} onChange={(e) => setSubjectForm({ ...subjectForm, name: { ...subjectForm.name, en: e.target.value } })} className={inputCls(showErrors && !subjectForm.name.en.trim())} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (KM) <span className="text-rose-500">*</span></label>
                  <input placeholder="មូលដ្ឋានគ្រឹះរ៉ូបូត" value={subjectForm.name.km} onChange={(e) => setSubjectForm({ ...subjectForm, name: { ...subjectForm.name, km: e.target.value } })} className={inputCls(showErrors && !subjectForm.name.km.trim(), 'font-khmer')} />
                </div>
                <select value={subjectForm.type} onChange={(e) => setSubjectForm({ ...subjectForm, type: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  {Object.entries(SUBJECT_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>Type: {v}</option>
                  ))}
                </select>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Teacher</label>
                  <select value={subjectForm.defaultTeacherId} onChange={(e) => setSubjectForm({ ...subjectForm, defaultTeacherId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    <option value="">-- Optional --</option>
                    {teachers.map((t) => (
                      <option key={t._id} value={t._id}>{t.fullName?.en || t.staffCode}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Linked Grades (optional)</label>
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 border border-slate-200 rounded-lg bg-slate-50">
                    {grades.map((g) => {
                      const checked = subjectForm.gradeIds.includes(g._id);
                      return (
                        <button
                          key={g._id}
                          type="button"
                          onClick={() => toggleGradeInSubject(g._id)}
                          className={`px-2 py-1 rounded text-[11px] font-semibold border transition cursor-pointer ${
                            checked ? 'bg-[#0a2558] text-white border-[#0a2558]' : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                          }`}
                        >
                          {g.code}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60">
                    <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Add Subject'}
                  </button>
                  {editingId && (
                    <button type="button" onClick={() => resetFormForTab('subjects')} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">Cancel</button>
                  )}
                </div>
              </form>
            )}

            {activeTab === 'classrooms' && (
              <form noValidate onSubmit={submitClassroom} className="space-y-3">
                <h2 className="text-sm font-bold">{editingId ? 'Edit Classroom' : 'New Classroom'}</h2>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Code <span className="text-rose-500">*</span></label>
                    <input placeholder="e.g. RM-101" value={roomForm.code} onChange={(e) => setRoomForm({ ...roomForm, code: e.target.value })} className={inputCls(showErrors && !roomForm.code.trim())} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Capacity</label>
                    <input type="number" min="1" value={roomForm.capacity} onChange={(e) => setRoomForm({ ...roomForm, capacity: Number(e.target.value) || 1 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (EN) <span className="text-rose-500">*</span></label>
                  <input placeholder="Room 101" value={roomForm.name.en} onChange={(e) => setRoomForm({ ...roomForm, name: { ...roomForm.name, en: e.target.value } })} className={inputCls(showErrors && !roomForm.name.en.trim())} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (KM) <span className="text-rose-500">*</span></label>
                  <input placeholder="បន្ទប់ ១០១" value={roomForm.name.km} onChange={(e) => setRoomForm({ ...roomForm, name: { ...roomForm.name, km: e.target.value } })} className={inputCls(showErrors && !roomForm.name.km.trim(), 'font-khmer')} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input placeholder="Room #" value={roomForm.roomNumber} onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                  <input placeholder="Building" value={roomForm.building} onChange={(e) => setRoomForm({ ...roomForm, building: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                  <input placeholder="Floor" value={roomForm.floor} onChange={(e) => setRoomForm({ ...roomForm, floor: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                </div>
                <select value={roomForm.roomType} onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  {Object.entries(ROOM_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>Type: {v}</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select value={roomForm.academicYearId} onChange={(e) => setRoomForm({ ...roomForm, academicYearId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
                    <option value="">Academic Year...</option>
                    {years.map((y) => (
                      <option key={y._id} value={y._id}>{y.code}</option>
                    ))}
                  </select>
                  <select value={roomForm.gradeId} onChange={(e) => setRoomForm({ ...roomForm, gradeId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
                    <option value="">Grade...</option>
                    {grades.map((g) => (
                      <option key={g._id} value={g._id}>{g.name?.en || g.code}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={roomForm.shiftId} onChange={(e) => setRoomForm({ ...roomForm, shiftId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
                    <option value="">Shift...</option>
                    {shifts.map((s) => (
                      <option key={s._id} value={s._id}>{s.name?.en || s.code}</option>
                    ))}
                  </select>
                  <select value={roomForm.homeroomTeacherId} onChange={(e) => setRoomForm({ ...roomForm, homeroomTeacherId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
                    <option value="">Homeroom Teacher...</option>
                    {teachers.map((t) => (
                      <option key={t._id} value={t._id}>{t.fullName?.en || t.staffCode}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2 pt-1">
                  <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60">
                    <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Add Classroom'}
                  </button>
                  {editingId && (
                    <button type="button" onClick={() => resetFormForTab('classrooms')} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">Cancel</button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* RIGHT: List Card */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 overflow-x-auto">
            {activeTab === 'years' && (
              <>
                <h3 className="text-sm font-bold mb-3">All Academic Years ({years.length})</h3>
                {years.length === 0 ? (
                  <EmptyState title="No academic years yet" message="Add your first academic year on the left." />
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2">Code</th>
                        <th className="py-2">Name</th>
                        <th className="py-2">Dates</th>
                        <th className="py-2">Status</th>
                        <th className="py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {years.map((y) => (
                        <tr key={y._id}>
                          <td className="py-2.5 font-mono text-xs font-bold">
                            {y.code}
                            {y.isCurrent && (
                              <span className="ml-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                                <Star className="w-2.5 h-2.5 fill-amber-500" /> Current
                              </span>
                            )}
                          </td>
                          <td className="py-2.5">
                            <div className="font-semibold text-xs">{y.name?.en}</div>
                            <div className="text-[11px] text-slate-500 font-khmer">{y.name?.km}</div>
                          </td>
                          <td className="py-2.5 text-xs text-slate-600">
                            {y.startDate ? fmtDateInput(y.startDate) : '—'} → {y.endDate ? fmtDateInput(y.endDate) : '—'}
                          </td>
                          <td className="py-2.5"><StatusBadge status={y.status} /></td>
                          <td className="py-2.5 text-right space-x-1 whitespace-nowrap">
                            {!y.isCurrent && (
                              <button type="button" onClick={() => handleSetCurrentYear(y._id)} className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold">
                                Set Current
                              </button>
                            )}
                            <button type="button" onClick={() => { setEditingId(y._id); setYearForm({ code: y.code || '', name: y.name || { en: '', km: '' }, startDate: fmtDateInput(y.startDate), endDate: fmtDateInput(y.endDate), status: y.status || 'upcoming', isCurrent: Boolean(y.isCurrent), description: y.description || { en: '', km: '' }, isActive: y.isActive !== false }); }} className="p-1.5 rounded hover:bg-slate-100">
                              <SquarePen className="w-4 h-4 text-slate-500" />
                            </button>
                            <button type="button" onClick={() => setDeleteTarget({ endpoint: '/admin/school/academic-years', item: y, label: y.code })} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            )}

            {activeTab === 'shifts' && (
              <>
                <h3 className="text-sm font-bold mb-3">All Study Shifts ({shifts.length})</h3>
                {shifts.length === 0 ? (
                  <EmptyState title="No shifts yet" message="Add morning, afternoon, or full-day shifts." />
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2">Code</th>
                        <th className="py-2">Shift Name</th>
                        <th className="py-2">Schedule</th>
                        <th className="py-2">Active</th>
                        <th className="py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {shifts.map((s) => (
                        <tr key={s._id}>
                          <td className="py-2.5 font-mono text-xs">{s.code}</td>
                          <td className="py-2.5">
                            <div className="font-semibold text-xs">{s.name?.en}</div>
                            <div className="text-[11px] text-slate-500 font-khmer">{s.name?.km}</div>
                          </td>
                          <td className="py-2.5 text-xs text-slate-600">{s.startTime || '—'} – {s.endTime || '—'}</td>
                          <td className="py-2.5">
                            <button type="button" onClick={() => toggleActive('/admin/school/shifts', s)} className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${s.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                              {s.isActive ? 'Active' : 'Hidden'}
                            </button>
                          </td>
                          <td className="py-2.5 text-right space-x-1 whitespace-nowrap">
                            <button type="button" onClick={() => { setEditingId(s._id); setShiftForm({ code: s.code || '', name: s.name || { en: '', km: '' }, startTime: s.startTime || '', endTime: s.endTime || '', order: s.order ?? 0, description: s.description || { en: '', km: '' }, isActive: s.isActive !== false }); }} className="p-1.5 rounded hover:bg-slate-100">
                              <SquarePen className="w-4 h-4 text-slate-500" />
                            </button>
                            <button type="button" onClick={() => setDeleteTarget({ endpoint: '/admin/school/shifts', item: s, label: s.name?.en || s.code })} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            )}

            {activeTab === 'grades' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-bold">All Grade Levels ({filteredGrades.length})</h3>
                  <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                    <option value="">All Stages</option>
                    {Object.entries(STAGE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                {filteredGrades.length === 0 ? (
                  <EmptyState title="No grade levels found" message="Add a grade level or change the stage filter." />
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2">Code</th>
                        <th className="py-2">Grade Name</th>
                        <th className="py-2">Stage</th>
                        <th className="py-2">Tuition ($)</th>
                        <th className="py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredGrades.map((g) => (
                        <tr key={g._id}>
                          <td className="py-2.5 font-mono text-xs font-bold">{g.code}</td>
                          <td className="py-2.5">
                            <div className="font-semibold text-xs">{g.name?.en}</div>
                            <div className="text-[11px] text-slate-500 font-khmer">{g.name?.km}</div>
                          </td>
                          <td className="py-2.5">
                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                              {STAGE_LABELS[g.stage] || g.stage}
                            </span>
                          </td>
                          <td className="py-2.5 text-xs font-semibold">${g.defaultTuitionFeeUsd ?? 0}</td>
                          <td className="py-2.5 text-right space-x-1 whitespace-nowrap">
                            <button type="button" onClick={() => { setEditingId(g._id); setGradeForm({ code: g.code || '', name: g.name || { en: '', km: '' }, stage: g.stage || 'primary', order: g.order ?? 0, defaultTuitionFeeUsd: g.defaultTuitionFeeUsd ?? 0, description: g.description || { en: '', km: '' }, isActive: g.isActive !== false }); }} className="p-1.5 rounded hover:bg-slate-100">
                              <SquarePen className="w-4 h-4 text-slate-500" />
                            </button>
                            <button type="button" onClick={() => setDeleteTarget({ endpoint: '/admin/school/grades', item: g, label: g.name?.en || g.code })} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            )}

            {activeTab === 'subjects' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-bold">All Subjects & Courses ({filteredSubjects.length})</h3>
                  <select value={subjectTypeFilter} onChange={(e) => setSubjectTypeFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                    <option value="">All Types</option>
                    {Object.entries(SUBJECT_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                {filteredSubjects.length === 0 ? (
                  <EmptyState title="No subjects found" message="Add a subject or tech course on the left." />
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2">Code</th>
                        <th className="py-2">Subject / Course</th>
                        <th className="py-2">Type</th>
                        <th className="py-2">Hrs/Wk</th>
                        <th className="py-2">Sessions</th>
                        <th className="py-2">Grades</th>
                        <th className="py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSubjects.map((sb) => (
                        <tr key={sb._id}>
                          <td className="py-2.5 font-mono text-xs font-bold">{sb.code}</td>
                          <td className="py-2.5">
                            <div className="font-semibold text-xs">{sb.name?.en}</div>
                            <div className="text-[11px] text-slate-500 font-khmer">{sb.name?.km}</div>
                            {sb.defaultTeacherId?.fullName?.en && (
                              <div className="text-[10px] text-slate-400">Teacher: {sb.defaultTeacherId.fullName.en}</div>
                            )}
                          </td>
                          <td className="py-2.5">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                              {SUBJECT_TYPE_LABELS[sb.type] || sb.type}
                            </span>
                          </td>
                          <td className="py-2.5 text-xs">{sb.hoursPerWeek ?? 0}h</td>
                          <td className="py-2.5 text-xs font-semibold text-slate-700">
                            <div>{sb.totalSessions ?? 0}</div>
                            {(sb.monthlyFeeUsd > 0 || sb.courseFeeUsd > 0 || sb.semesterFeeUsd > 0) && (
                              <div className="text-[10px] font-bold text-emerald-700 mt-0.5 space-y-0.5">
                                {sb.monthlyFeeUsd > 0 && <div>${sb.monthlyFeeUsd}/mo</div>}
                                {sb.courseFeeUsd > 0 && <div>${sb.courseFeeUsd}/course</div>}
                                {sb.semesterFeeUsd > 0 && <div>${sb.semesterFeeUsd}/sem</div>}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5">
                            <div className="flex flex-wrap gap-1 max-w-[200px]">
                              {grades.length === 0 ? (
                                <span className="text-[10px] text-slate-400">No grades setup</span>
                              ) : (
                                grades.map((g) => {
                                  const assigned = (sb.gradeIds || []).some(
                                    (item) => item && (item._id || item) === g._id
                                  );
                                  return (
                                    <button
                                      key={g._id}
                                      type="button"
                                      onClick={() => quickToggleSubjectGrade(sb, g._id)}
                                      title={assigned ? `Click to remove ${g.name?.en || g.code}` : `Click to assign ${g.name?.en || g.code}`}
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border transition cursor-pointer ${
                                        assigned
                                          ? 'bg-[#0a2558] text-white border-[#0a2558]'
                                          : 'bg-slate-50 text-slate-500 border-slate-200 hover:border-slate-400'
                                      }`}
                                    >
                                      {g.code}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 text-right space-x-1 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(sb._id);
                                setSubjectForm({
                                  code: sb.code || '',
                                  name: sb.name || { en: '', km: '' },
                                  type: sb.type || 'core',
                                  hoursPerWeek: sb.hoursPerWeek ?? 2,
                                  totalSessions: sb.totalSessions ?? 0,
                                monthlyFeeUsd: sb.monthlyFeeUsd ?? 0,
                                courseFeeUsd: sb.courseFeeUsd ?? 0,
                                semesterFeeUsd: sb.semesterFeeUsd ?? 0,
                                registrationFeeUsd: sb.registrationFeeUsd ?? 0,
                                  gradeIds: (sb.gradeIds || [])
                                    .filter(Boolean)
                                    .map((g) => g._id || g)
                                    .filter((id) => grades.some((gr) => gr._id === id)),
                                  defaultTeacherId: sb.defaultTeacherId?._id || sb.defaultTeacherId || '',
                                  description: sb.description || { en: '', km: '' },
                                  isActive: sb.isActive !== false,
                                });
                              }}
                              className="p-1.5 rounded hover:bg-slate-100"
                            >
                              <SquarePen className="w-4 h-4 text-slate-500" />
                            </button>
                            <button type="button" onClick={() => setDeleteTarget({ endpoint: '/admin/school/subjects', item: sb, label: sb.name?.en || sb.code })} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            )}

            {activeTab === 'classrooms' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-bold">All Classrooms ({filteredRooms.length})</h3>
                  <select value={roomTypeFilter} onChange={(e) => setRoomTypeFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                    <option value="">All Room Types</option>
                    {Object.entries(ROOM_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                {filteredRooms.length === 0 ? (
                  <EmptyState title="No classrooms found" message="Add a classroom or lab on the left." />
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2">Classroom</th>
                        <th className="py-2">Grade / Shift</th>
                        <th className="py-2">Occupancy</th>
                        <th className="py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRooms.map((r) => {
                        const occupied = r.studentCount || 0;
                        const cap = r.capacity || 30;
                        const pct = Math.min(100, Math.round((occupied / cap) * 100));
                        const barColor = pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500';
                        return (
                          <tr key={r._id}>
                            <td className="py-2.5">
                              <div className="font-semibold text-xs text-slate-900">{r.name?.en} <span className="font-mono text-[10px] text-slate-400">({r.code})</span></div>
                              <div className="text-[11px] text-slate-500 font-khmer">{r.name?.km}</div>
                              <div className="text-[10px] text-slate-400">
                                {ROOM_TYPE_LABELS[r.roomType] || r.roomType}{r.building ? ` • ${r.building}` : ''}{r.floor ? ` • Fl ${r.floor}` : ''}
                              </div>
                            </td>
                            <td className="py-2.5 text-xs">
                              <div className="font-semibold text-slate-800">{r.gradeId?.name?.en || '—'}</div>
                              <div className="text-[11px] text-slate-500">
                                {r.shiftId?.name?.en || '—'}{r.academicYearId?.code ? ` • ${r.academicYearId.code}` : ''}
                              </div>
                              {r.homeroomTeacherId?.fullName?.en && (
                                <div className="text-[10px] text-slate-400">HR: {r.homeroomTeacherId.fullName.en}</div>
                              )}
                            </td>
                            <td className="py-2.5 w-36">
                              <div className="flex justify-between text-[11px] font-semibold mb-1">
                                <span>{occupied} / {cap}</span>
                                <span className="text-slate-400">{pct}%</span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                <div className={`h-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
                              </div>
                            </td>
                            <td className="py-2.5 text-right space-x-1 whitespace-nowrap">
                              <button type="button" onClick={() => openRoster(r)} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold">
                                <Users className="w-3 h-3" /> Roster
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(r._id);
                                  setRoomForm({
                                    code: r.code || '',
                                    name: r.name || { en: '', km: '' },
                                    roomNumber: r.roomNumber || '',
                                    building: r.building || '',
                                    floor: r.floor || '',
                                    capacity: r.capacity ?? 30,
                                    roomType: r.roomType || 'standard',
                                    academicYearId: r.academicYearId?._id || r.academicYearId || '',
                                    gradeId: r.gradeId?._id || r.gradeId || '',
                                    shiftId: r.shiftId?._id || r.shiftId || '',
                                    homeroomTeacherId: r.homeroomTeacherId?._id || r.homeroomTeacherId || '',
                                    description: r.description || { en: '', km: '' },
                                    isActive: r.isActive !== false,
                                  });
                                }}
                                className="p-1.5 rounded hover:bg-slate-100"
                              >
                                <SquarePen className="w-4 h-4 text-slate-500" />
                              </button>
                              <button type="button" onClick={() => setDeleteTarget({ endpoint: '/admin/school/classrooms', item: r, label: r.name?.en || r.code })} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Classroom Roster Modal */}
      {rosterOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setRosterOpen(false)}>
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {rosterData.classroom?.name?.en || 'Classroom'} Roster
                </h3>
                <p className="text-xs text-slate-500">
                  {rosterData.students?.length || 0} / {rosterData.classroom?.capacity || 30} students assigned
                </p>
              </div>
              <button type="button" onClick={() => setRosterOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              {rosterLoading ? (
                <LoadingSkeleton rows={4} />
              ) : rosterData.students?.length === 0 ? (
                <EmptyState title="No students assigned yet" message="Go to Students to assign students into this classroom." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {rosterData.students.map((st) => (
                    <div key={st._id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {st.photoUrl ? (
                          <img src={resolveMediaUrl(st.photoUrl)} alt={st.fullNameEn} className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-blue-50 text-[#0a2558] flex items-center justify-center text-xs font-bold">
                            {(st.fullNameEn || 'S').charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">{st.fullNameEn} <span className="font-mono text-[10px] text-slate-400">({st.studentCode})</span></div>
                          <div className="text-[11px] text-slate-500 font-khmer truncate">{st.fullNameKm}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          {(st.subjectIds || []).length} subjects
                        </span>
                        <StatusBadge status={st.enrollmentStatus || 'active'} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
              <Link href="/admin/school/students" className="text-xs font-bold text-[#0a2558] hover:underline">
                Manage & Assign Students →
              </Link>
              <button type="button" onClick={() => setRosterOpen(false)} className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Confirm Delete"
        message={`Delete "${deleteTarget?.label}"? Existing student records will keep their saved labels.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`${deleteTarget.endpoint}/${deleteTarget.item._id}`, { method: 'DELETE' });
            toast.success('Deleted successfully');
            setDeleteTarget(null);
            loadAll();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </AdminShell>
  );
}
