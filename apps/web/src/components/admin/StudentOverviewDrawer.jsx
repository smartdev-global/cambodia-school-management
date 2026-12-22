'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  X,
  User,
  ClipboardCheck,
  BookOpen,
  Receipt,
  Award,
  CreditCard,
  Phone,
  MapPin,
  Building2,
} from 'lucide-react';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { StatusBadge, LoadingSkeleton } from '@/components/admin/AdminUi';
import { formatCambodiaAddress } from '@/components/CambodiaAddressPicker';

export function StudentOverviewDrawer({ studentId, onClose }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('overview');

  useEffect(() => {
    if (!studentId) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    setTab('overview');
    adminFetch(`/admin/school/students/${studentId}/overview`)
      .then((res) => {
        if (active) setData(res.data || null);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load student profile');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  useEffect(() => {
    if (!studentId) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [studentId, onClose]);

  if (!studentId) return null;

  const student = data?.student;
  const att = data?.attendance;
  const scores = data?.scores || [];
  const invoices = data?.invoices?.items || [];
  const invTotals = data?.invoices?.totals || { totalUsd: 0, paidUsd: 0, balanceUsd: 0 };
  const certs = data?.certificates || [];

  const tabs = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'attendance', label: `Attendance (${att?.summary?.rate ?? 100}%)`, icon: ClipboardCheck },
    { id: 'grades', label: `Grades (${scores.length})`, icon: BookOpen },
    { id: 'invoices', label: `Invoices (${invoices.length})`, icon: Receipt },
    { id: 'certificates', label: `Certificates (${certs.length})`, icon: Award },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[1px]" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex items-center gap-3 min-w-0">
            {student?.photoUrl ? (
              <img
                src={resolveMediaUrl(student.photoUrl)}
                alt={student.fullNameEn}
                className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-[#0a2558] text-[#facc15] flex items-center justify-center font-extrabold text-sm shrink-0">
                {(student?.fullNameEn || 'S').charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-[#0a2558] truncate">
                {student?.fullNameEn || 'Student 360° Profile'}
              </div>
              {student && (
                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold">{student.studentCode}</span>
                  {student.fullNameKm && <span className="font-khmer">{student.fullNameKm}</span>}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student profile"
            className="p-2 rounded-xl hover:bg-slate-200/70 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-100 flex flex-wrap gap-1.5 bg-white">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  active ? 'bg-[#0a2558] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading ? (
            <LoadingSkeleton rows={6} />
          ) : error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
              {error}
            </div>
          ) : !student ? null : (
            <>
              {tab === 'overview' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                      <div className="text-[10px] font-bold uppercase text-emerald-700">Attendance</div>
                      <div className="text-xl font-extrabold text-emerald-800 mt-0.5">{att?.summary?.rate ?? 100}%</div>
                      <div className="text-[10px] text-emerald-700">{att?.summary?.total || 0} records</div>
                    </div>
                    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3">
                      <div className="text-[10px] font-bold uppercase text-blue-700">Total Billed</div>
                      <div className="text-xl font-extrabold text-[#0a2558] mt-0.5">${invTotals.totalUsd.toFixed(2)}</div>
                      <div className="text-[10px] text-blue-700">Paid ${invTotals.paidUsd.toFixed(2)}</div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Balance Due</div>
                      <div className={`text-xl font-extrabold mt-0.5 ${invTotals.balanceUsd > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                        ${invTotals.balanceUsd.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-500">{certs.length} certificate(s)</div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5 text-xs">
                    <div className="font-bold text-slate-900">Enrollment &amp; Guardian Details</div>
                    <div className="grid grid-cols-2 gap-2.5 text-slate-600">
                      <div><span className="text-slate-400">Grade:</span> <strong className="text-slate-800">{student.gradeId?.name?.en || student.gradeLevel || '—'}</strong></div>
                      <div><span className="text-slate-400">Classroom:</span> <strong className="text-slate-800">{student.classroomId?.name?.en || student.classroom || '—'}</strong></div>
                      <div><span className="text-slate-400">Shift:</span> <strong className="text-slate-800 capitalize">{student.shiftId?.name?.en || student.studyShift || '—'}</strong></div>
                      <div><span className="text-slate-400">Year:</span> <strong className="text-slate-800">{student.academicYearId?.code || student.academicYear || '—'}</strong></div>
                      <div className="col-span-2 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#1d6ef5]" />
                        <span>{student.branchId?.name?.en || 'Main Campus'}</span>
                      </div>
                      <div className="col-span-2 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#1d6ef5]" />
                        <strong className="text-slate-800">{student.guardianName}</strong>
                        <span className="font-mono text-slate-500">({student.guardianPhone})</span>
                      </div>
                      {formatCambodiaAddress(student.cambodiaAddress, 'en') && (
                        <div className="col-span-2 flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#1d6ef5] shrink-0 mt-0.5" />
                          <span>{formatCambodiaAddress(student.cambodiaAddress, 'en')}</span>
                        </div>
                      )}
                    </div>
                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <StatusBadge status={student.tuitionStatus} />
                      <StatusBadge status={student.enrollmentStatus || 'active'} />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link href="/admin/school/student-cards" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700">
                      <CreditCard className="w-3.5 h-3.5 text-[#1d6ef5]" /> Print ID Card
                    </Link>
                    <Link href="/admin/school/invoices" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700">
                      <Receipt className="w-3.5 h-3.5 text-emerald-600" /> Tuition Invoices
                    </Link>
                    <Link href="/admin/school/certificates" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700">
                      <Award className="w-3.5 h-3.5 text-amber-600" /> Issue Certificate
                    </Link>
                  </div>
                </div>
              )}

              {tab === 'attendance' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-emerald-50 p-2.5"><div className="text-[10px] font-bold text-emerald-700">Present</div><div className="text-lg font-extrabold text-emerald-800">{att?.summary?.present || 0}</div></div>
                    <div className="rounded-xl bg-amber-50 p-2.5"><div className="text-[10px] font-bold text-amber-700">Late</div><div className="text-lg font-extrabold text-amber-800">{att?.summary?.late || 0}</div></div>
                    <div className="rounded-xl bg-rose-50 p-2.5"><div className="text-[10px] font-bold text-rose-700">Absent</div><div className="text-lg font-extrabold text-rose-800">{att?.summary?.absent || 0}</div></div>
                    <div className="rounded-xl bg-blue-50 p-2.5"><div className="text-[10px] font-bold text-blue-700">Excused</div><div className="text-lg font-extrabold text-blue-800">{att?.summary?.excused || 0}</div></div>
                  </div>
                  {(att?.records || []).length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">No attendance records yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {att.records.map((r) => (
                        <div key={r._id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-mono font-bold text-slate-800">{r.date}</span>
                            {r.subjectId?.name?.en && <span className="text-slate-500 ml-2">· {r.subjectId.name.en}</span>}
                          </div>
                          <StatusBadge status={r.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'grades' && (
                scores.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No exam scores recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {scores.map((s) => (
                      <div key={s._id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{s.subjectId?.name?.en || 'Subject'}</div>
                          <div className="text-[11px] text-slate-500 capitalize">{String(s.term || '').replace(/_/g, ' ')}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-800">{s.score} / {s.maxScore || 100}</span>
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] font-extrabold">{s.letterGrade || '—'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {tab === 'invoices' && (
                invoices.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No tuition invoices found.</p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {invoices.map((inv) => (
                      <div key={inv._id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-mono font-bold text-slate-900">{inv.invoiceCode}</div>
                          <div className="text-[11px] text-slate-500">Due: {inv.dueDate || '—'}</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-slate-800">${Number(inv.totalUsd ?? inv.totalAmountUsd ?? 0).toFixed(2)}</span>
                          <StatusBadge status={inv.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {tab === 'certificates' && (
                certs.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No certificates issued yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {certs.map((c) => (
                      <div key={c._id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{c.title?.en}</div>
                          <div className="text-[11px] font-mono text-slate-500">{c.certificateCode}</div>
                        </div>
                        <StatusBadge status={c.status} />
                      </div>
                    ))}
                  </div>
                )
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
