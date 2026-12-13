'use client';

import { useEffect, useState } from 'react';
import { Plus, Globe, Lock, SquarePen, Trash2, Smartphone, Download } from 'lucide-react';
import { downloadCsv } from '@/lib/csvExport';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { ConfirmModal, LoadingSkeleton, ErrorBanner, PaginationBar, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/context/ToastContext';
import { isValidEmail, isValidPhone, sanitizeCambodiaPhone } from '@/lib/validators';

const INITIAL = {
  staffCode: '',
  fullName: { km: '', en: '' },
  position: { km: '', en: '' },
  department: 'primary',
  branchId: '',
  qualifications: { km: '', en: '' },
  bio: { km: '', en: '' },
  email: '',
  phone: '',
  photoUrl: '',
  isPublicApproved: false,
};

export default function TeachersManagementPage() {
  const { toast } = useToast();
  const [teachers, setTeachers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [branchFilter, setBranchFilter] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    adminFetch('/admin/school/branches?limit=100')
      .then((res) => setBranches(res.data || []))
      .catch(() => {});
    const onBranch = (e) => {
      setBranchFilter(e.detail || '');
      setPage(1);
    };
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ limit: '20', page: String(page), search: debouncedSearch });
      if (branchFilter) qs.set('branchId', branchFilter);
      const res = await adminFetch(`/admin/school/teachers?${qs.toString()}`);
      setTeachers(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load teachers');
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => { load(); }, [page, debouncedSearch, branchFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    const emailInvalid = Boolean(form.email?.trim()) && !isValidEmail(form.email);
    const phoneInvalid = Boolean(form.phone?.trim()) && !isValidPhone(form.phone);
    if (
      !form.staffCode.trim() ||
      !form.fullName?.en?.trim() ||
      !form.fullName?.km?.trim() ||
      !form.position?.en?.trim() ||
      !form.position?.km?.trim() ||
      emailInvalid ||
      phoneInvalid
    ) {
      toast.error(
        emailInvalid
          ? 'Please enter a valid staff email address'
          : phoneInvalid
          ? 'Please enter a valid staff phone number'
          : 'Please fill in all required staff fields'
      );
      return;
    }
    try {
      if (editingId) {
        await adminFetch(`/admin/school/teachers/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        toast.success('Teacher/Staff updated');
      } else {
        await adminFetch('/admin/school/teachers', { method: 'POST', body: JSON.stringify(form) });
        toast.success('Teacher/Staff added');
      }
      setForm(INITIAL);
      setEditingId(null);
      setShowErrors(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const togglePublic = async (t) => {
    await adminFetch(`/admin/school/teachers/${t._id}/public-approval`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublicApproved: !t.isPublicApproved }),
    });
    toast.success(t.isPublicApproved ? 'Removed from public website' : 'Approved for public website');
    load();
  };

  return (
    <AdminShell
      title="Teachers & Staff"
      subtitle="Create, edit, delete school staff and approve public website profiles"
      actions={
        <button
          type="button"
          onClick={() =>
            downloadCsv({
              filename: `teachers-${new Date().toISOString().slice(0, 10)}.csv`,
              columns: [
                { label: 'Code', key: 'staffCode' },
                { label: 'Full Name (EN)', value: (r) => r.fullName?.en || '' },
                { label: 'Full Name (KM)', value: (r) => r.fullName?.km || '' },
                { label: 'Position (EN)', value: (r) => r.position?.en || '' },
                { label: 'Department', key: 'department' },
                { label: 'Phone', key: 'phone' },
                { label: 'Email', key: 'email' },
                { label: 'Salary (USD)', key: 'salaryUsd' },
              ],
              rows: teachers,
            })
          }
          disabled={teachers.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-700 disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Teacher / Staff' : 'Add Teacher / Staff'}</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Staff Code <span className="text-rose-500">*</span></label>
              <input
                required
                type="text"
                value={form.staffCode}
                onChange={(e) => setForm({ ...form, staffCode: e.target.value })}
                placeholder="TCH-010"
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  showErrors && !form.staffCode.trim() ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Department</label>
              <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="leadership">Leadership</option>
                <option value="kindergarten">Kindergarten</option>
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="high_school">High School</option>
                <option value="administration">Administration</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">School Branch</label>
            <select
              value={form.branchId || ''}
              onChange={(e) => setForm({ ...form, branchId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">-- All / Unassigned --</option>
              {branches.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.name?.en || b.code} {b.isMain ? '(Main)' : ''}
                </option>
              ))}
            </select>
          </div>
          <BilingualInput label="Full Name" required showError={showErrors} value={form.fullName} onChange={(fullName) => setForm({ ...form, fullName })} />
          <BilingualInput label="Position / Title" required showError={showErrors} value={form.position} onChange={(position) => setForm({ ...form, position })} />
          <BilingualInput label="Qualifications" value={form.qualifications} onChange={(qualifications) => setForm({ ...form, qualifications })} />
          <BilingualInput label="Short Bio" multiline value={form.bio} onChange={(bio) => setForm({ ...form, bio })} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Private Email (HR)</label>
              <input
                type="email"
                placeholder="teacher@school.edu.kh"
                value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  showErrors && form.email?.trim() && !isValidEmail(form.email)
                    ? 'border-rose-500 focus:ring-rose-200'
                    : 'border-slate-300 focus:ring-[#1d6ef5]'
                }`}
              />
              {showErrors && form.email?.trim() && !isValidEmail(form.email) && (
                <p className="text-[11px] text-rose-600 mt-1">Invalid email address</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Private Phone (HR)</label>
              <input
                type="tel"
                inputMode="tel"
                maxLength={13}
                placeholder="012345678"
                value={form.phone || ''}
                onChange={(e) => setForm({ ...form, phone: sanitizeCambodiaPhone(e.target.value) })}
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  showErrors && form.phone?.trim() && !isValidPhone(form.phone)
                    ? 'border-rose-500 focus:ring-rose-200'
                    : 'border-slate-300 focus:ring-[#1d6ef5]'
                }`}
              />
              {showErrors && form.phone?.trim() && !isValidPhone(form.phone) && (
                <p className="text-[11px] text-rose-600 mt-1">Invalid phone number</p>
              )}
            </div>
          </div>
          <ImageUploadField
            label="Profile Photo"
            folder="teachers"
            value={form.photoUrl}
            onChange={(photoUrl) => setForm({ ...form, photoUrl })}
          />
          <label className="inline-flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={form.isPublicApproved} onChange={(e) => setForm({ ...form, isPublicApproved: e.target.checked })} />
            Approve profile for Public Website
          </label>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Save Staff'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 divide-y divide-slate-100">
          <div className="pb-3">
            <input
              type="text"
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              placeholder="Search teachers by name, code, or department..."
              className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <ErrorBanner message={errorMsg} onRetry={load} />
          {loadingList ? (
            <LoadingSkeleton rows={5} />
          ) : teachers.length === 0 ? (
            <EmptyState title="No teachers found" message="Try adjusting your search or add a new staff member." />
          ) : (
            teachers.map((t) => (
            <div key={t._id} className="virtual-row py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                {t.photoUrl ? (
                  <img
                    src={resolveMediaUrl(t.photoUrl)}
                    alt={t.fullName?.en || 'Staff'}
                    loading="lazy"
                    decoding="async"
                    className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-blue-50 text-[#0a2558] border border-blue-100 flex items-center justify-center text-xs font-extrabold shrink-0">
                    {(t.fullName?.en || 'T').charAt(0)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-slate-900 truncate">
                    {t.fullName?.en} <span className="text-xs text-slate-400">({t.staffCode})</span>
                  </div>
                  <div className="text-xs text-slate-500 truncate flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span>{t.position?.en} • {t.department}</span>
                    {t.branchId?.name?.en && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-50 text-[#0a2558] text-[10px] font-bold">
                        {t.branchId.name.en}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {t.boundDeviceId && (
                  <button
                    type="button"
                    title={`Reset Bound Device (${t.boundDeviceLabel || 'Registered phone'})`}
                    onClick={async () => {
                      try {
                        await adminFetch(`/admin/school/teachers/${t._id}/reset-device`, { method: 'POST' });
                        toast.success(`Device reset for ${t.fullName?.en || t.staffCode}`);
                        load();
                      } catch (err) {
                        toast.error(err.message);
                      }
                    }}
                    className="p-1.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => togglePublic(t)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    t.isPublicApproved ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.isPublicApproved ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {t.isPublicApproved ? 'Public' : 'Private'}
                </button>
                <button
                  onClick={() => {
                    setEditingId(t._id);
                    setForm({
                      staffCode: t.staffCode || '',
                      fullName: t.fullName || { km: '', en: '' },
                      position: t.position || { km: '', en: '' },
                      department: t.department || 'primary',
                      branchId: t.branchId?._id || t.branchId || '',
                      qualifications: t.qualifications || { km: '', en: '' },
                      bio: t.bio || { km: '', en: '' },
                      email: t.email || '',
                      phone: t.phone || '',
                      photoUrl: t.photoUrl || '',
                      isPublicApproved: Boolean(t.isPublicApproved),
                    });
                  }}
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                >
                  <SquarePen className="w-4 h-4 text-slate-500" />
                </button>
                <button onClick={() => setDeleteTarget(t)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
          )}
          <PaginationBar meta={meta} onPageChange={setPage} />
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Teacher / Staff"
        message={`Delete "${deleteTarget?.fullName?.en}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/school/teachers/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('Teacher/Staff deleted');
          setDeleteTarget(null);
          load();
        }}
      />
    </AdminShell>
  );
}
