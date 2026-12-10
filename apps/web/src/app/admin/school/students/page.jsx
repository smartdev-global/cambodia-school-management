'use client';

import { useEffect, useState } from 'react';
import { Plus, Lock, SquarePen, Trash2, Download } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal, LoadingSkeleton, ErrorBanner, PaginationBar, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/context/ToastContext';
import { isValidPhone } from '@/lib/validators';
import { CambodiaAddressPicker, formatCambodiaAddress } from '@/components/CambodiaAddressPicker';

const INITIAL = {
  studentCode: '',
  fullNameKm: '',
  fullNameEn: '',
  gender: 'female',
  gradeLevel: 'Grade 1',
  academicYear: '2026-2027',
  programTrack: 'bilingual',
  studyShift: 'full_day',
  classroom: '',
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
  const [shiftFilter, setShiftFilter] = useState('');
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ limit: '20', page: String(page), search: debouncedSearch });
      if (tuitionFilter) qs.set('tuitionStatus', tuitionFilter);
      if (shiftFilter) qs.set('studyShift', shiftFilter);
      const res = await adminFetch(`/admin/school/students?${qs.toString()}`);
      setStudents(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load students');
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => { load(); }, [page, debouncedSearch, tuitionFilter, shiftFilter]);

  const exportCsv = () => {
    const headers = ['Code', 'Name (EN)', 'Name (KM)', 'Gender', 'Academic Year', 'Grade', 'Room', 'Program', 'Shift', 'Guardian', 'Phone', 'Tuition USD', 'Tuition Status', 'Enrollment'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = students.map((s) => [
      s.studentCode, s.fullNameEn, s.fullNameKm, s.gender, s.academicYear || '2026-2027',
      s.gradeLevel, s.classroom || '', s.programTrack || 'bilingual', s.studyShift || 'full_day',
      s.guardianName, s.guardianPhone, s.tuitionFeeUsd ?? 0, s.tuitionStatus, s.enrollmentStatus || 'active',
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
    if (
      !form.studentCode.trim() ||
      !form.fullNameEn.trim() ||
      !form.fullNameKm.trim() ||
      !form.gradeLevel.trim() ||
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
      if (editingId) {
        await adminFetch(`/admin/school/students/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        toast.success('Student record updated');
      } else {
        await adminFetch('/admin/school/students', { method: 'POST', body: JSON.stringify(form) });
        toast.success('Student enrolled');
      }
      setForm(INITIAL);
      setEditingId(null);
      setShowErrors(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AdminShell
      title="Student Records (Private)"
      subtitle="Create, edit, and manage internal student & guardian records — never exposed publicly"
    >
      <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
        <Lock className="w-4 h-4 shrink-0" />
        Privacy Guarantee: Student records require authenticated RBAC permission (`school.students.manage`) and have zero public endpoints.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Student' : 'Enroll Student'}</h2>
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
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Grade Level <span className="text-rose-500">*</span></label>
            <input required placeholder="Grade Level" value={form.gradeLevel} onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })} className={inputCls(showErrors && !form.gradeLevel.trim())} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Academic Year</label>
              <input placeholder="2026-2027" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Classroom</label>
              <input placeholder="e.g. Room 101" value={form.classroom} onChange={(e) => setForm({ ...form, classroom: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={form.programTrack} onChange={(e) => setForm({ ...form, programTrack: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="bilingual">Program: Bilingual</option>
              <option value="khmer_moeys">Program: Khmer MoEYS</option>
              <option value="english_iep">Program: English IEP</option>
            </select>
            <select value={form.studyShift} onChange={(e) => setForm({ ...form, studyShift: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="full_day">Shift: Full Day</option>
              <option value="morning">Shift: Morning</option>
              <option value="afternoon">Shift: Afternoon</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Annual / Term Tuition (USD)</label>
            <input type="number" min="0" value={form.tuitionFeeUsd} onChange={(e) => setForm({ ...form, tuitionFeeUsd: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Guardian Name <span className="text-rose-500">*</span></label>
            <input required placeholder="Guardian Name" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} className={inputCls(showErrors && !form.guardianName.trim())} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Guardian Phone <span className="text-rose-500">*</span></label>
            <input required placeholder="e.g. 012 345 678" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} className={inputCls(showErrors && !isValidPhone(form.guardianPhone))} />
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
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 overflow-x-auto">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search code, name, grade, phone..."
                className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
              >
                <option value="">All Shifts</option>
                <option value="full_day">Full Day</option>
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
              </select>
              <select
                value={tuitionFilter}
                onChange={(e) => setTuitionFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
              >
                <option value="">All Tuition</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
                <option value="unpaid">Unpaid</option>
              </select>
            </div>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2">Code</th>
                <th className="py-2">Student Name</th>
                <th className="py-2">Grade</th>
                <th className="py-2">Guardian</th>
                <th className="py-2">Tuition</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingList ? (
                <tr>
                  <td colSpan={6}><LoadingSkeleton rows={5} /></td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6}><EmptyState title="No students found" message="Try adjusting your filters or enroll a student." /></td>
                </tr>
              ) : (
                students.map((s) => (
                <tr key={s._id} className="virtual-row">
                  <td className="py-2.5 font-mono text-xs">{s.studentCode}</td>
                  <td className="py-2.5">
                    <div className="flex items-center gap-2.5">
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
                      <div>
                        <div className="font-semibold">{s.fullNameEn}</div>
                        <div className="text-xs text-slate-500 font-khmer">{s.fullNameKm}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 text-xs">
                    <div className="font-semibold text-slate-800">{s.gradeLevel}{s.classroom ? ` • ${s.classroom}` : ''}</div>
                    <div className="text-[11px] text-slate-500 capitalize">
                      {(s.programTrack || 'bilingual').replace(/_/g, ' ')} • {(s.studyShift || 'full_day').replace(/_/g, ' ')}
                    </div>
                  </td>
                  <td className="py-2.5 text-xs">
                    <div>{s.guardianName} • {s.guardianPhone}</div>
                    {formatCambodiaAddress(s.cambodiaAddress, 'en') && (
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[200px]">
                        {formatCambodiaAddress(s.cambodiaAddress, 'en')}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 space-x-1">
                    <StatusBadge status={s.tuitionStatus} />
                    <StatusBadge status={s.enrollmentStatus || 'active'} />
                  </td>
                  <td className="py-2.5 text-right space-x-1">
                    <button
                      onClick={() => {
                        setEditingId(s._id);
                        setForm({
                          studentCode: s.studentCode || '',
                          fullNameKm: s.fullNameKm || '',
                          fullNameEn: s.fullNameEn || '',
                          gradeLevel: s.gradeLevel || '',
                          academicYear: s.academicYear || '2026-2027',
                          programTrack: s.programTrack || 'bilingual',
                          studyShift: s.studyShift || 'full_day',
                          classroom: s.classroom || '',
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
                      className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                    >
                      <SquarePen className="w-4 h-4 text-slate-500" />
                    </button>
                    <button onClick={() => setDeleteTarget(s)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
          <ErrorBanner message={errorMsg} onRetry={load} />
          <PaginationBar meta={meta} onPageChange={setPage} />
        </div>
      </div>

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
        }}
      />
    </AdminShell>
  );
}
