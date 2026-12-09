'use client';

import { useEffect, useState } from 'react';
import { Plus, Lock, SquarePen, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal } from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const INITIAL = {
  studentCode: '',
  fullNameKm: '',
  fullNameEn: '',
  gender: 'female',
  gradeLevel: 'Grade 1',
  guardianName: '',
  guardianPhone: '',
  tuitionStatus: 'paid',
  enrollmentStatus: 'active',
  photoUrl: '',
};

export default function StudentsManagementPage() {
  const { toast } = useToast();
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    const res = await adminFetch(`/admin/school/students?limit=50&search=${encodeURIComponent(search)}`);
    setStudents(res.data || []);
  };
  useEffect(() => { load().catch(() => {}); }, [search]);

  const inputCls = (invalid, extra = '') =>
    `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${extra} ${
      invalid ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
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
      !form.guardianPhone.trim()
    ) {
      toast.error('Please fill in all required student fields');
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
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Guardian Name <span className="text-rose-500">*</span></label>
            <input required placeholder="Guardian Name" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} className={inputCls(showErrors && !form.guardianName.trim())} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Guardian Phone <span className="text-rose-500">*</span></label>
            <input required placeholder="Guardian Phone" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} className={inputCls(showErrors && !form.guardianPhone.trim())} />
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
          <div className="mb-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search students by code, name, or grade..."
              className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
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
              {students.map((s) => (
                <tr key={s._id}>
                  <td className="py-2.5 font-mono text-xs">{s.studentCode}</td>
                  <td className="py-2.5">
                    <div className="flex items-center gap-2.5">
                      {s.photoUrl ? (
                        <img
                          src={resolveMediaUrl(s.photoUrl)}
                          alt={s.fullNameEn || 'Student'}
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
                  <td className="py-2.5 text-xs">{s.gradeLevel}</td>
                  <td className="py-2.5 text-xs">{s.guardianName} • {s.guardianPhone}</td>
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
              ))}
            </tbody>
          </table>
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
