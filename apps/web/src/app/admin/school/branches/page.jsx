'use client';

import { useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  SquarePen,
  Trash2,
  Star,
  Phone,
  Mail,
  MapPin,
  Users,
  DoorOpen,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import {
  ConfirmModal,
  LoadingSkeleton,
  ErrorBanner,
  EmptyState,
} from '@/components/admin/AdminUi';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { CambodiaAddressPicker, formatCambodiaAddress } from '@/components/CambodiaAddressPicker';

const INITIAL_ADDRESS = {
  provinceCode: '',
  provinceName: { km: '', en: '' },
  districtCode: '',
  districtName: { km: '', en: '' },
  communeCode: '',
  communeName: { km: '', en: '' },
  villageCode: '',
  villageName: { km: '', en: '' },
  streetDetail: '',
};

const INITIAL = {
  code: '',
  name: { en: '', km: '' },
  phone: '',
  email: '',
  address: { en: '', km: '' },
  cambodiaAddress: INITIAL_ADDRESS,
  googleMapUrl: '',
  teacherStartTime: '07:30',
  graceMinutes: 15,
  managerId: '',
  logoUrl: '',
  isMain: false,
  isActive: true,
};

export default function SchoolBranchesPage() {
  const { toast } = useToast();
  const [branches, setBranches] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [brRes, optRes] = await Promise.all([
        adminFetch('/admin/school/branches?limit=100'),
        adminFetch('/admin/school/academics/options'),
      ]);
      setBranches(brRes.data || []);
      setTeachers(optRes.data?.teachers || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load school branches');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const inputCls = (invalid, extra = '') =>
    `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${extra} ${
      invalid ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
    }`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.code.trim() || !form.name.en.trim() || !form.name.km.trim()) {
      toast.error('Please fill in required branch fields');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await adminFetch(`/admin/school/branches/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        toast.success('Branch updated');
      } else {
        await adminFetch('/admin/school/branches', { method: 'POST', body: JSON.stringify(form) });
        toast.success('Branch created');
      }
      setForm(INITIAL);
      setEditingId(null);
      setShowErrors(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const setMain = async (id) => {
    try {
      await adminFetch(`/admin/school/branches/${id}/set-main`, { method: 'PATCH' });
      toast.success('Main campus updated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleActive = async (branch) => {
    try {
      await adminFetch(`/admin/school/branches/${branch._id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !branch.isActive }),
      });
      toast.success(branch.isActive ? 'Branch deactivated' : 'Branch activated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const activeCount = branches.filter((b) => b.isActive).length;
  const mainBranch = branches.find((b) => b.isMain);

  return (
    <AdminShell
      title="School Branches"
      subtitle="Manage campuses, branch contacts, managers, and student/classroom counts"
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-slate-900">{branches.length}</div>
            <div className="text-xs text-slate-500">Total Branches</div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-slate-900">{activeCount}</div>
            <div className="text-xs text-slate-500">Active Campuses</div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
            <Star className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-slate-900 truncate">{mainBranch?.name?.en || 'Not set'}</div>
            <div className="text-xs text-slate-500">Main Campus</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Branch' : 'New School Branch'}</h2>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Branch Code <span className="text-rose-500">*</span></label>
            <input placeholder="e.g. PP-MAIN" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className={inputCls(showErrors && !form.code.trim())} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (EN) <span className="text-rose-500">*</span></label>
            <input placeholder="Phnom Penh Main Campus" value={form.name.en} onChange={(e) => setForm({ ...form, name: { ...form.name, en: e.target.value } })} className={inputCls(showErrors && !form.name.en.trim())} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (KM) <span className="text-rose-500">*</span></label>
            <input placeholder="សាខាភ្នំពេញ" value={form.name.km} onChange={(e) => setForm({ ...form, name: { ...form.name, km: e.target.value } })} className={inputCls(showErrors && !form.name.km.trim(), 'font-khmer')} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Phone</label>
              <input placeholder="012 345 678" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email</label>
              <input type="email" placeholder="branch@school.edu.kh" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <CambodiaAddressPicker
            label="Branch Address (Cambodia MEF)"
            value={form.cambodiaAddress}
            onChange={(cambodiaAddress) =>
              setForm({
                ...form,
                cambodiaAddress,
                address: {
                  en: formatCambodiaAddress(cambodiaAddress, 'en'),
                  km: formatCambodiaAddress(cambodiaAddress, 'km'),
                },
              })
            }
          />
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Campus Manager</label>
            <select value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="">-- Optional --</option>
              {teachers.map((t) => (
                <option key={t._id} value={t._id}>{t.fullName?.en || t.staffCode}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Google Maps URL</label>
            <input placeholder="https://maps.google.com/..." value={form.googleMapUrl} onChange={(e) => setForm({ ...form, googleMapUrl: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Teacher Start Time</label>
              <input type="time" value={form.teacherStartTime || '07:30'} onChange={(e) => setForm({ ...form, teacherStartTime: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Late Grace (min)</label>
              <input type="number" min={0} max={120} value={form.graceMinutes ?? 15} onChange={(e) => setForm({ ...form, graceMinutes: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <ImageUploadField label="Branch Logo / Photo" folder="branches" value={form.logoUrl} onChange={(logoUrl) => setForm({ ...form, logoUrl })} />
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input type="checkbox" checked={form.isMain} onChange={(e) => setForm({ ...form, isMain: e.target.checked })} />
            Set as Main Campus
          </label>
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Add Branch'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); setShowErrors(false); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold mb-3">All Branches ({branches.length})</h3>
          {loading ? (
            <LoadingSkeleton rows={4} />
          ) : branches.length === 0 ? (
            <EmptyState title="No branches yet" message="Create your first school branch on the left." />
          ) : (
            <div className="space-y-3">
              {branches.map((b) => (
                <div key={b._id} className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition">
                  <div className="flex items-start gap-3 min-w-0">
                    {b.logoUrl ? (
                      <img src={resolveMediaUrl(b.logoUrl)} alt={b.name?.en} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#0a2558] border border-blue-100 flex items-center justify-center shrink-0">
                        <Building2 className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{b.name?.en}</span>
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{b.code}</span>
                        {b.isMain && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            <Star className="w-2.5 h-2.5 fill-amber-500" /> Main
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 font-khmer">{b.name?.km}</div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        {b.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {b.phone}</span>}
                        {b.email && <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" /> {b.email}</span>}
                        {(formatCambodiaAddress(b.cambodiaAddress, 'en') || b.address?.en) && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {formatCambodiaAddress(b.cambodiaAddress, 'en') || b.address.en}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[11px] font-semibold">
                          <Users className="w-3 h-3" /> {b.studentCount || 0} students
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-50 text-purple-700 text-[11px] font-semibold">
                          <DoorOpen className="w-3 h-3" /> {b.classroomCount || 0} rooms
                        </span>
                        {b.managerId?.fullName?.en && (
                          <span className="text-[11px] text-slate-500">Manager: {b.managerId.fullName.en}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!b.isMain && (
                      <button type="button" onClick={() => setMain(b._id)} className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold">
                        Set Main
                      </button>
                    )}
                    <button type="button" onClick={() => toggleActive(b)} className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${b.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {b.isActive ? 'Active' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(b._id);
                        setShowErrors(false);
                        setForm({
                          code: b.code || '',
                          name: b.name || { en: '', km: '' },
                          phone: b.phone || '',
                          email: b.email || '',
                          address: b.address || { en: '', km: '' },
                          cambodiaAddress: b.cambodiaAddress || INITIAL_ADDRESS,
                          googleMapUrl: b.googleMapUrl || '',
                          teacherStartTime: b.teacherStartTime || '07:30',
                          graceMinutes: typeof b.graceMinutes === 'number' ? b.graceMinutes : 15,
                          managerId: b.managerId?._id || b.managerId || '',
                          logoUrl: b.logoUrl || '',
                          isMain: Boolean(b.isMain),
                          isActive: b.isActive !== false,
                        });
                      }}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                    >
                      <SquarePen className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(b)} className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete School Branch"
        message={`Delete branch "${deleteTarget?.name?.en}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/school/branches/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Branch deleted');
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
