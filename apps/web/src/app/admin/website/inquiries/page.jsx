'use client';

import { useEffect, useState } from 'react';
import { Trash2, UserPlus, Download } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { StatusBadge, ConfirmModal } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export default function InquiriesPage() {
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [inquiries, setInquiries] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [notesDraft, setNotesDraft] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    const qs = new URLSearchParams({ limit: '50' });
    if (typeFilter) qs.set('type', typeFilter);
    if (statusFilter) qs.set('status', statusFilter);
    const res = await adminFetch(`/admin/website/inquiries?${qs.toString()}`);
    setInquiries(res.data || []);
  };
  useEffect(() => { load().catch(() => {}); }, [typeFilter, statusFilter]);

  const updateStatus = async (id, status) => {
    try {
      await adminFetch(`/admin/website/inquiries/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
      toast.success(`Inquiry marked ${status.replace('_', ' ')}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveNotes = async (id) => {
    try {
      await adminFetch(`/admin/website/inquiries/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ adminNotes: notesDraft[id] ?? '' }),
      });
      toast.success('Admin notes saved');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const convertToStudent = async (inq) => {
    try {
      const res = await adminFetch(`/admin/website/inquiries/${inq._id}/convert-student`, { method: 'POST' });
      toast.success(`Converted to student ${res.data.student.studentCode}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const exportCsv = () => {
    const headers = ['Date', 'Type', 'Form', 'Status', 'Full Name', 'Phone', 'Email', 'Student', 'Grade', 'Message / Responses'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = inquiries.map((inq) => {
      const respText = Array.isArray(inq.responses) && inq.responses.length > 0
        ? inq.responses.map((r) => `${r.label?.en || r.name}: ${Array.isArray(r.value) ? r.value.join(', ') : r.value}`).join(' | ')
        : inq.message;
      return [
        formatDate(inq.createdAt),
        inq.type,
        inq.formTitle || inq.formSlug || '',
        inq.status,
        inq.fullName,
        inq.phone,
        inq.email,
        inq.studentName,
        inq.gradeApplying,
        respText,
      ].map(esc).join(',');
    });
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title="Contact & Admission Inquiries"
      subtitle="Review, update status, export CSV, and enroll incoming inquiries"
      actions={
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-sm"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      }
    >
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex gap-2">
            {['', 'contact', 'admission', 'custom'].map((t) => (
              <button
                key={t || 'all'}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                  typeFilter === t ? 'bg-[#1e1348] text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {t || 'All Types'}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            {['', 'new', 'in_progress', 'resolved'].map((st) => (
              <button
                key={st || 'all-status'}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                  statusFilter === st ? 'bg-[#6d4aff] text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {st ? st.replace('_', ' ') : 'All Status'}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {inquiries.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No inquiries found.</p>
          ) : (
            inquiries.map((inq) => (
              <div key={inq._id} className="py-4 flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">{inq.type}</span>
                    {inq.formTitle && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-[#1d6ef5]">
                        {inq.formTitle}
                      </span>
                    )}
                    <StatusBadge status={inq.status} />
                    <span className="font-semibold text-sm text-slate-900">{inq.fullName}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {inq.phone} {inq.email ? `• ${inq.email}` : ''} {inq.studentName ? `• Student: ${inq.studentName} (${inq.gradeApplying})` : ''}
                  </div>
                  {Array.isArray(inq.responses) && inq.responses.length > 0 ? (
                    <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 rounded-xl p-3 border border-slate-100">
                      {inq.responses.map((resp, idx) => {
                        const displayVal = Array.isArray(resp.value) ? resp.value.join(', ') : String(resp.value ?? '');
                        if (!displayVal) return null;
                        return (
                          <div key={resp.fieldId || idx} className="text-xs">
                            <span className="font-semibold text-slate-500">{resp.label?.en || resp.name}: </span>
                            <span className="text-slate-800">{displayVal}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-700 mt-2">{inq.message}</p>
                  )}
                  <div className="mt-2.5 flex items-center gap-2 max-w-md">
                    <input
                      type="text"
                      placeholder="Add internal admin note..."
                      value={notesDraft[inq._id] ?? inq.adminNotes ?? ''}
                      onChange={(e) => setNotesDraft({ ...notesDraft, [inq._id]: e.target.value })}
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => saveNotes(inq._id)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {inq.type === 'admission' && inq.status !== 'resolved' && hasPermission('school.students.manage') && (
                    <button
                      onClick={() => convertToStudent(inq)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Enroll Student
                    </button>
                  )}
                  {['new', 'in_progress', 'resolved'].map((st) => (
                    <button
                      key={st}
                      onClick={() => updateStatus(inq._id, st)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold capitalize border ${
                        inq.status === st ? 'bg-[#1e1348] text-white border-[#1e1348]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                  <button onClick={() => setDeleteTarget(inq)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Inquiry"
        message={`Delete inquiry from "${deleteTarget?.fullName}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/website/inquiries/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Inquiry deleted');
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
