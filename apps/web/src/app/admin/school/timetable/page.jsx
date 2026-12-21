'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  CalendarClock,
  Plus,
  SquarePen,
  Trash2,
  Printer,
  LayoutGrid,
  List,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ConfirmModal, LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const DAYS = [
  { id: 'mon', label: 'Monday', short: 'Mon' },
  { id: 'tue', label: 'Tuesday', short: 'Tue' },
  { id: 'wed', label: 'Wednesday', short: 'Wed' },
  { id: 'thu', label: 'Thursday', short: 'Thu' },
  { id: 'fri', label: 'Friday', short: 'Fri' },
  { id: 'sat', label: 'Saturday', short: 'Sat' },
  { id: 'sun', label: 'Sunday', short: 'Sun' },
];

const COLOR_PRESETS = ['#0a2558', '#1d6ef5', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2'];

const INITIAL = {
  branchId: '',
  academicYearId: '',
  classroomId: '',
  shiftId: '',
  gradeId: '',
  subjectId: '',
  teacherId: '',
  dayOfWeek: 'mon',
  startTime: '08:00',
  endTime: '09:30',
  color: '#0a2558',
  note: '',
};

export default function ClassTimetablePage() {
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState('grid');
  const [slots, setSlots] = useState([]);
  const [branches, setBranches] = useState([]);
  const [options, setOptions] = useState({
    academicYears: [],
    shifts: [],
    grades: [],
    subjects: [],
    classrooms: [],
    teachers: [],
  });

  const [branchFilter, setBranchFilter] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('admin_branch_id') || '';
    return '';
  });
  const [classroomFilter, setClassroomFilter] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('');
  const [shiftFilter, setShiftFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [conflictMsg, setConflictMsg] = useState('');

  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams();
      if (branchFilter) qs.set('branchId', branchFilter);
      if (classroomFilter) qs.set('classroomId', classroomFilter);
      if (teacherFilter) qs.set('teacherId', teacherFilter);
      if (shiftFilter) qs.set('shiftId', shiftFilter);

      const [slotRes, optRes, brRes] = await Promise.all([
        adminFetch(`/admin/school/timetable?${qs.toString()}`),
        adminFetch('/admin/school/academics/options'),
        adminFetch('/admin/school/branches?limit=100'),
      ]);
      setSlots(slotRes.data || []);
      setOptions({
        academicYears: optRes.data?.academicYears || [],
        shifts: optRes.data?.shifts || [],
        grades: optRes.data?.grades || [],
        subjects: optRes.data?.subjects || [],
        classrooms: optRes.data?.classrooms || [],
        teachers: optRes.data?.teachers || [],
      });
      setBranches(brRes.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load timetable');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const onBranch = (e) => setBranchFilter(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  useEffect(() => {
    load();
  }, [branchFilter, classroomFilter, teacherFilter, shiftFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setConflictMsg('');
    if (!form.classroomId || !form.subjectId || !form.startTime || !form.endTime) {
      toast.error('Please select Classroom, Subject, Start Time & End Time');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        branchId: form.branchId || branchFilter || null,
        academicYearId: form.academicYearId || null,
        shiftId: form.shiftId || null,
        gradeId: form.gradeId || null,
        teacherId: form.teacherId || null,
      };
      if (editingId) {
        await adminFetch(`/admin/school/timetable/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success('Schedule slot updated');
      } else {
        await adminFetch('/admin/school/timetable', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Class slot added');
      }
      setForm({ ...INITIAL, classroomId: form.classroomId, dayOfWeek: form.dayOfWeek });
      setEditingId(null);
      load();
    } catch (err) {
      setConflictMsg(err.message || 'Failed to save class slot');
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (s) => {
    setConflictMsg('');
    setEditingId(s._id);
    setForm({
      branchId: s.branchId?._id || s.branchId || '',
      academicYearId: s.academicYearId?._id || s.academicYearId || '',
      classroomId: s.classroomId?._id || s.classroomId || '',
      shiftId: s.shiftId?._id || s.shiftId || '',
      gradeId: s.gradeId?._id || s.gradeId || '',
      subjectId: s.subjectId?._id || s.subjectId || '',
      teacherId: s.teacherId?._id || s.teacherId || '',
      dayOfWeek: s.dayOfWeek || 'mon',
      startTime: s.startTime || '08:00',
      endTime: s.endTime || '09:30',
      color: s.color || '#0a2558',
      note: s.note || '',
    });
  };

  const slotsByDay = useMemo(() => {
    const map = {};
    for (const d of DAYS) map[d.id] = [];
    for (const s of slots) {
      if (map[s.dayOfWeek]) map[s.dayOfWeek].push(s);
    }
    for (const d of DAYS) {
      map[d.id].sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    }
    return map;
  }, [slots]);

  const handlePrintTimetable = () => {
    const src = document.getElementById('timetable-printable');
    if (!src) {
      window.print();
      return;
    }
    document.getElementById('tt-direct-print-root')?.remove();
    document.getElementById('tt-print-style')?.remove();

    const portal = document.createElement('div');
    portal.id = 'tt-direct-print-root';

    const header = document.createElement('div');
    header.style.cssText = 'margin-bottom:12px;padding-bottom:8px;border-bottom:2px solid #0a2558;display:flex;justify-content:space-between;align-items:flex-end;';
    const activeFilters = [
      classroomFilter ? `Classroom: ${options.classrooms.find((r) => r._id === classroomFilter)?.name?.en || ''}` : '',
      teacherFilter ? `Teacher: ${options.teachers.find((t) => t._id === teacherFilter)?.fullName?.en || ''}` : '',
      shiftFilter ? `Shift: ${options.shifts.find((s) => s._id === shiftFilter)?.name?.en || ''}` : '',
      branchFilter ? `Branch: ${branches.find((b) => b._id === branchFilter)?.name?.en || ''}` : '',
    ].filter(Boolean).join(' • ') || 'All Classes';
    const leftCol = document.createElement('div');
    const titleEl = document.createElement('div');
    titleEl.style.cssText = 'font-size:18px;font-weight:900;color:#0a2558;';
    titleEl.textContent = 'Class Timetable';
    const subEl = document.createElement('div');
    subEl.style.cssText = 'font-size:11px;color:#475569;margin-top:2px;';
    subEl.textContent = activeFilters;
    leftCol.appendChild(titleEl);
    leftCol.appendChild(subEl);

    const rightCol = document.createElement('div');
    rightCol.style.cssText = 'font-size:10px;color:#64748b;';
    rightCol.textContent = `Printed ${new Date().toLocaleDateString()}`;

    header.appendChild(leftCol);
    header.appendChild(rightCol);
    portal.appendChild(header);
    portal.appendChild(src.cloneNode(true));
    document.body.appendChild(portal);

    const style = document.createElement('style');
    style.id = 'tt-print-style';
    style.textContent = `
      @page { size: A4 landscape; margin: 10mm; }
      @media print {
        html, body {
          background: #ffffff !important;
          height: auto !important;
          overflow: visible !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body.printing-tt > *:not(#tt-direct-print-root) { display: none !important; }
        #tt-direct-print-root { display: block !important; width: 100% !important; }
        #tt-direct-print-root * { visibility: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        #tt-direct-print-root .print\\:hidden { display: none !important; }
        #tt-direct-print-root .grid { display: grid !important; grid-template-columns: repeat(4, minmax(0, 1fr)) !important; gap: 10px !important; }
      }
    `;
    document.head.appendChild(style);
    document.body.classList.add('printing-tt');

    const cleanup = () => {
      document.body.classList.remove('printing-tt');
      portal.remove();
      style.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  return (
    <AdminShell
      title="Class Timetable"
      subtitle="Weekly Mon–Sun schedule with automatic Teacher & Classroom conflict detection"
      actions={
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md cursor-pointer ${viewMode === 'grid' ? 'bg-[#0a2558] text-white' : 'text-slate-600'}`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Weekly Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md cursor-pointer ${viewMode === 'list' ? 'bg-[#0a2558] text-white' : 'text-slate-600'}`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
          </div>
          <button
            type="button"
            onClick={handlePrintTimetable}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 grid grid-cols-2 md:grid-cols-4 gap-3 print:hidden">
        <select value={classroomFilter} onChange={(e) => setClassroomFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
          <option value="">All Classrooms</option>
          {options.classrooms.map((r) => (
            <option key={r._id} value={r._id}>{r.name?.en || r.code}</option>
          ))}
        </select>
        <select value={teacherFilter} onChange={(e) => setTeacherFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
          <option value="">All Teachers</option>
          {options.teachers.map((t) => (
            <option key={t._id} value={t._id}>{t.fullName?.en || t.staffCode}</option>
          ))}
        </select>
        <select value={shiftFilter} onChange={(e) => setShiftFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
          <option value="">All Shifts</option>
          {options.shifts.map((sh) => (
            <option key={sh._id} value={sh._id}>{sh.name?.en || sh.code}</option>
          ))}
        </select>
        <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white">
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b._id} value={b._id}>{b.name?.en || b.code}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Form Card */}
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit print:hidden">
          <h2 className="text-sm font-bold flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4 text-[#0a2558]" />
            {editingId ? 'Edit Class Slot' : 'Add Class Slot'}
          </h2>

          {conflictMsg && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{conflictMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Classroom <span className="text-rose-500">*</span></label>
            <select value={form.classroomId} onChange={(e) => setForm({ ...form, classroomId: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
              <option value="">-- Select Classroom --</option>
              {options.classrooms.map((r) => (
                <option key={r._id} value={r._id}>{r.name?.en || r.code}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subject / Course <span className="text-rose-500">*</span></label>
            <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
              <option value="">-- Select Subject --</option>
              {options.subjects.map((sb) => (
                <option key={sb._id} value={sb._id}>{sb.name?.en || sb.code} ({sb.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Teacher</label>
            <select value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
              <option value="">-- Optional --</option>
              {options.teachers.map((t) => (
                <option key={t._id} value={t._id}>{t.fullName?.en || t.staffCode}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Day of Week</label>
            <select value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
              {DAYS.map((d) => (
                <option key={d.id} value={d.id}>{d.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Start Time</label>
              <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">End Time</label>
              <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Block Color</label>
            <div className="flex items-center gap-1.5">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  className={`w-6 h-6 rounded-full border-2 cursor-pointer ${form.color === c ? 'border-slate-900 scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <input placeholder="Note (optional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Slot' : 'Add Slot'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); setConflictMsg(''); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Timetable Display */}
        <div id="timetable-printable" className="lg:col-span-3">
          {loading ? (
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <LoadingSkeleton rows={5} />
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {DAYS.map((day) => {
                const daySlots = slotsByDay[day.id] || [];
                return (
                  <div key={day.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                    <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#0a2558]">{day.label}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">{daySlots.length}</span>
                    </div>
                    <div className="p-2.5 space-y-2 flex-1 min-h-[120px]">
                      {daySlots.length === 0 ? (
                        <div className="text-[11px] text-slate-400 text-center py-6">No classes</div>
                      ) : (
                        daySlots.map((s) => (
                          <div
                            key={s._id}
                            className="rounded-lg p-2.5 text-white space-y-1 shadow-xs relative group"
                            style={{ backgroundColor: s.color || '#0a2558' }}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold opacity-90">
                                <Clock className="w-2.5 h-2.5" /> {s.startTime}–{s.endTime}
                              </span>
                              <div className="flex gap-1 opacity-85 group-hover:opacity-100 print:hidden">
                                <button type="button" onClick={() => handleEdit(s)} className="p-0.5 rounded hover:bg-white/20">
                                  <SquarePen className="w-3 h-3" />
                                </button>
                                <button type="button" onClick={() => setDeleteTarget(s)} className="p-0.5 rounded hover:bg-white/20">
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            <div className="text-xs font-extrabold leading-tight">
                              {s.subjectId?.name?.en || s.subjectId?.code || 'Subject'}
                            </div>
                            <div className="text-[10px] opacity-90">
                              {s.classroomId?.name?.en || s.classroomId?.code || 'Room'}
                            </div>
                            {s.teacherId?.fullName?.en && (
                              <div className="text-[10px] opacity-80 truncate">
                                {s.teacherId.fullName.en}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              {slots.length === 0 ? (
                <EmptyState title="No class slots yet" message="Add your first timetable slot on the left." />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[640px] text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                        <th className="py-3 px-3">Day & Time</th>
                        <th className="py-3 px-3">Subject</th>
                        <th className="py-3 px-3">Classroom</th>
                        <th className="py-3 px-3">Teacher</th>
                        <th className="py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {slots.map((s) => (
                        <tr key={s._id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3 text-xs">
                            <span className="font-bold uppercase text-[#0a2558]">{s.dayOfWeek}</span>
                            <div className="text-[11px] text-slate-500">{s.startTime} – {s.endTime}</div>
                          </td>
                          <td className="py-3 px-3 text-xs">
                            <span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ backgroundColor: s.color || '#0a2558' }} />
                            <span className="font-bold text-slate-900">{s.subjectId?.name?.en || s.subjectId?.code}</span>
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-700">{s.classroomId?.name?.en || s.classroomId?.code}</td>
                          <td className="py-3 px-3 text-xs text-slate-600">{s.teacherId?.fullName?.en || '—'}</td>
                          <td className="py-3 px-3 text-right">
                            <div className="inline-flex gap-1.5">
                              <button type="button" onClick={() => handleEdit(s)} className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600">
                                <SquarePen className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => setDeleteTarget(s)} className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Timetable Slot"
        message={`Delete "${deleteTarget?.subjectId?.name?.en || 'class slot'}" (${deleteTarget?.dayOfWeek?.toUpperCase()} ${deleteTarget?.startTime}–${deleteTarget?.endTime})?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/school/timetable/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Class slot deleted');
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
