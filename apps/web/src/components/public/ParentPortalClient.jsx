'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  UserCheck,
  CalendarDays,
  ClipboardCheck,
  Award,
  Receipt,
  Clock,
  FilePlus2,
  LogOut,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  BookOpen,
  Building2,
  Send,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { t, getApiBase, resolveMediaUrl } from '@/lib/api';

const STORAGE_KEY = 'school_parent_portal_creds';

const DAYS = [
  { key: 'mon', en: 'Monday', km: 'ច័ន្ទ' },
  { key: 'tue', en: 'Tuesday', km: 'អង្គារ' },
  { key: 'wed', en: 'Wednesday', km: 'ពុធ' },
  { key: 'thu', en: 'Thursday', km: 'ព្រហស្បតិ៍' },
  { key: 'fri', en: 'Friday', km: 'សុក្រ' },
  { key: 'sat', en: 'Saturday', km: 'សៅរ៍' },
  { key: 'sun', en: 'Sunday', km: 'អាទិត្យ' },
];

const ATT_BADGE = {
  present: 'bg-emerald-100 text-emerald-800',
  late: 'bg-amber-100 text-amber-800',
  absent: 'bg-rose-100 text-rose-800',
  excused: 'bg-blue-100 text-blue-800',
};

const STATUS_BADGE = {
  paid: 'bg-emerald-100 text-emerald-800',
  partial: 'bg-amber-100 text-amber-800',
  unpaid: 'bg-rose-100 text-rose-800',
  overdue: 'bg-rose-100 text-rose-800',
  approved: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-amber-100 text-amber-800',
  rejected: 'bg-rose-100 text-rose-800',
  active: 'bg-emerald-100 text-emerald-800',
};

export function ParentPortalClient() {
  const { lang } = useLanguage();
  const isKm = lang === 'km';

  const [studentCode, setStudentCode] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('timetable');

  const today = new Date().toISOString().slice(0, 10);
  const [leaveForm, setLeaveForm] = useState({
    leaveType: 'sick',
    startDate: today,
    endDate: today,
    reason: '',
  });
  const [submittingLeave, setSubmittingLeave] = useState(false);
  const [leaveMsg, setLeaveMsg] = useState({ type: '', text: '' });

  const fetchPortal = async (code, phone, silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await fetch(`${getApiBase()}/public/portal/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentCode: code.trim(), guardianPhone: phone.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json?.data) {
        throw new Error(json?.message || (isKm ? 'រកមិនឃើញព័ត៌មានសិស្សទេ' : 'Student record not found'));
      }
      setData(json.data);
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ studentCode: code.trim(), guardianPhone: phone.trim() }));
      } catch {
        // ignore storage restrictions
      }
    } catch (err) {
      if (!silent) setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.studentCode && parsed?.guardianPhone) {
          setStudentCode(parsed.studentCode);
          setGuardianPhone(parsed.guardianPhone);
          fetchPortal(parsed.studentCode, parsed.guardianPhone, false);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const handleLookup = (e) => {
    e.preventDefault();
    if (!studentCode.trim() || !guardianPhone.trim()) {
      setError(isKm ? 'សូមបញ្ចូលលេខកូដសិស្ស និងលេខទូរស័ព្ទអាណាព្យាបាល។' : 'Please enter both Student ID and Guardian Phone.');
      return;
    }
    fetchPortal(studentCode, guardianPhone);
  };

  const handleSignOut = () => {
    setData(null);
    setError('');
    setLeaveMsg({ type: '', text: '' });
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    setLeaveMsg({ type: '', text: '' });
    if (!leaveForm.reason.trim()) {
      setLeaveMsg({ type: 'error', text: isKm ? 'សូមបញ្ជាក់មូលហេតុសុំច្បាប់។' : 'Please enter a reason for the leave request.' });
      return;
    }
    setSubmittingLeave(true);
    try {
      const res = await fetch(`${getApiBase()}/public/portal/leave-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentCode,
          guardianPhone,
          ...leaveForm,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || 'Failed to submit leave request');
      setLeaveMsg({
        type: 'success',
        text: isKm
          ? 'សំណើសុំច្បាប់ត្រូវបានផ្ញើទៅសាលាដោយជោគជ័យ!'
          : 'Leave request submitted! The school office will review it shortly.',
      });
      setLeaveForm({ leaveType: 'sick', startDate: today, endDate: today, reason: '' });
      fetchPortal(studentCode, guardianPhone, true);
    } catch (err) {
      setLeaveMsg({ type: 'error', text: err.message });
    } finally {
      setSubmittingLeave(false);
    }
  };

  if (!data) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-lg">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-[#0a2558] text-[#facc15] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#0a2558]">
              {isKm ? 'ចូលមើលព័ត៌មានសិស្ស' : 'Verify Student Record'}
            </h2>
            <p className="text-xs text-slate-500">
              {isKm
                ? 'ប្រើប្រាស់លេខកូដសិស្ស និងលេខទូរស័ព្ទអាណាព្យាបាលដែលបានចុះឈ្មោះ'
                : 'Enter your Student ID and registered Guardian Phone Number'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLookup} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {isKm ? 'លេខកូដសិស្ស (Student ID)' : 'Student ID'} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={studentCode}
              onChange={(e) => setStudentCode(e.target.value)}
              placeholder="e.g. STU-2026-20360"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/30 focus:border-[#1d6ef5]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {isKm ? 'លេខទូរស័ព្ទអាណាព្យាបាល' : 'Guardian Phone Number'} <span className="text-rose-500">*</span>
            </label>
            <input
              type="tel"
              value={guardianPhone}
              onChange={(e) => setGuardianPhone(e.target.value)}
              placeholder="e.g. 092 900 598"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/30 focus:border-[#1d6ef5]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-extrabold transition shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {loading
              ? (isKm ? 'កំពុងផ្ទៀងផ្ទាត់...' : 'Verifying...')
              : (isKm ? 'ចូលមើលប្រព័ន្ធមាតាបិតា' : 'Open Student Portal')}
          </button>
        </form>
      </div>
    );
  }

  const { student, attendance, scores, timetable, invoices, certificates, leaves } = data;
  const tabs = [
    { id: 'timetable', icon: Clock, label: isKm ? 'កាលវិភាគសិក្សា' : 'Timetable' },
    { id: 'attendance', icon: ClipboardCheck, label: `${isKm ? 'វត្តមាន' : 'Attendance'} (${attendance.summary.rate}%)` },
    { id: 'grades', icon: BookOpen, label: `${isKm ? 'ពិន្ទុ' : 'Grades'} (${scores.length})` },
    { id: 'invoices', icon: Receipt, label: `${isKm ? 'វិក្កយបត្រ' : 'Invoices'} (${invoices.length})` },
    { id: 'certificates', icon: Award, label: `${isKm ? 'វិញ្ញាបនបត្រ' : 'Certificates'} (${certificates.length})` },
    { id: 'leave', icon: FilePlus2, label: isKm ? 'សុំច្បាប់ឈប់សម្រាក' : 'Leave Request' },
  ];

  const unpaidBalance = invoices.reduce((sum, inv) => sum + Number(inv.balanceUsd || 0), 0);

  return (
    <div className="space-y-6">
      {/* Student Profile Summary Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          {student.photoUrl ? (
            <img
              src={resolveMediaUrl(student.photoUrl)}
              alt={student.fullNameEn}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-[#1d6ef5]/30 shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-[#0a2558] text-[#facc15] flex items-center justify-center text-xl font-extrabold shrink-0">
              {(student.fullNameEn || 'S').charAt(0)}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0a2558] truncate">{student.fullNameEn}</h2>
              {student.fullNameKm && (
                <span className="text-sm font-semibold text-slate-500 font-khmer">{student.fullNameKm}</span>
              )}
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5]">
                {student.studentCode}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              {student.gradeLabel && <span>{student.gradeLabel}{student.classroomLabel ? ` · ${student.classroomLabel}` : ''}</span>}
              {student.shiftLabel && <span className="capitalize">{student.shiftLabel}</span>}
              {student.branchName && (
                <span className="inline-flex items-center gap-1 text-[#0a2558] font-semibold">
                  <Building2 className="w-3.5 h-3.5 text-[#1d6ef5]" /> {t(student.branchName, lang)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <div className="text-[10px] font-bold uppercase text-emerald-700">{isKm ? 'វត្តមាន' : 'Attendance'}</div>
            <div className="text-base font-extrabold text-emerald-800">{attendance.summary.rate}%</div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
            <div className="text-[10px] font-bold uppercase text-slate-500">{isKm ? 'នៅជំពាក់' : 'Balance Due'}</div>
            <div className={`text-base font-extrabold ${unpaidBalance > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
              ${unpaidBalance.toFixed(2)}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> {isKm ? 'ចាកចេញ' : 'Switch Student'}
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-[#0a2558] text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        {activeTab === 'timetable' && (
          <div className="space-y-4">
            <h3 className="text-base font-extrabold text-[#0a2558]">
              {isKm ? 'កាលវិភាគសិក្សាប្រចាំសប្តាហ៍' : 'Weekly Class Timetable'}
            </h3>
            {timetable.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {isKm ? 'មិនទាន់មានកាលវិភាគសម្រាប់ថ្នាក់នេះទេ។' : 'No timetable slots published for this class yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {DAYS.map((day) => {
                  const slots = timetable.filter((s) => s.dayOfWeek === day.key);
                  if (slots.length === 0) return null;
                  return (
                    <div key={day.key} className="rounded-2xl border border-slate-200 p-4 bg-slate-50/60 space-y-2.5">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#1d6ef5]">
                        {isKm ? day.km : day.en}
                      </div>
                      {slots.map((slot) => (
                        <div key={slot._id} className="rounded-xl bg-white border border-slate-200 p-3 text-xs space-y-1">
                          <div className="font-bold text-[#0a2558]">{t(slot.subject, lang, 'Class')}</div>
                          <div className="font-mono text-[11px] text-slate-600">
                            {slot.startTime} – {slot.endTime}
                          </div>
                          {(slot.teacher || slot.room) && (
                            <div className="text-[11px] text-slate-500">
                              {slot.teacher ? t(slot.teacher, lang) : ''}{slot.room ? ` · ${slot.room}` : ''}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: isKm ? 'មករៀន' : 'Present', value: attendance.summary.present, cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
                { label: isKm ? 'យឺត' : 'Late', value: attendance.summary.late, cls: 'bg-amber-50 text-amber-800 border-amber-200' },
                { label: isKm ? 'អវត្តមាន' : 'Absent', value: attendance.summary.absent, cls: 'bg-rose-50 text-rose-800 border-rose-200' },
                { label: isKm ? 'មានច្បាប់' : 'Excused', value: attendance.summary.excused, cls: 'bg-blue-50 text-blue-800 border-blue-200' },
              ].map((stat) => (
                <div key={stat.label} className={`rounded-2xl border p-3.5 ${stat.cls}`}>
                  <div className="text-[11px] font-bold uppercase">{stat.label}</div>
                  <div className="text-2xl font-extrabold mt-0.5">{stat.value}</div>
                </div>
              ))}
            </div>
            {attendance.records.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {isKm ? 'មិនទាន់មានកំណត់ត្រាវត្តមានទេ។' : 'No attendance records found yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <tr>
                      <th className="py-2.5 px-3">{isKm ? 'កាលបរិច្ឆេទ' : 'Date'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'មុខវិជ្ជា' : 'Subject'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'ស្ថានភាព' : 'Status'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'ម៉ោងចូល' : 'Check-In'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendance.records.map((r) => (
                      <tr key={r._id}>
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{r.date}</td>
                        <td className="py-2.5 px-3 text-slate-600">{r.subject ? t(r.subject, lang) : '—'}</td>
                        <td className="py-2.5 px-3">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full font-bold capitalize ${ATT_BADGE[r.status] || 'bg-slate-100 text-slate-700'}`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{r.checkInTime || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'grades' && (
          <div className="space-y-4">
            <h3 className="text-base font-extrabold text-[#0a2558]">
              {isKm ? 'លទ្ធផលសិក្សា និងពិន្ទុ' : 'Academic Grades & Scores'}
            </h3>
            {scores.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {isKm ? 'មិនទាន់មានពិន្ទុប្រឡងទេ។' : 'No exam scores recorded yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <tr>
                      <th className="py-2.5 px-3">{isKm ? 'វគ្គប្រឡង' : 'Term'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'មុខវិជ្ជា' : 'Subject'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'ពិន្ទុ' : 'Score'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'និទ្ទេស' : 'Grade'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'មតិគ្រូ' : 'Remarks'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {scores.map((s) => (
                      <tr key={s._id}>
                        <td className="py-2.5 px-3 font-semibold capitalize text-slate-700">{String(s.term || '').replace(/_/g, ' ')}</td>
                        <td className="py-2.5 px-3 font-bold text-[#0a2558]">{s.subject ? t(s.subject, lang) : '—'}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{s.score} / {s.maxScore}</td>
                        <td className="py-2.5 px-3">
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] font-extrabold">
                            {s.letterGrade || '—'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">{s.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'invoices' && (
          <div className="space-y-4">
            <h3 className="text-base font-extrabold text-[#0a2558]">
              {isKm ? 'វិក្កយបត្រថ្លៃសិក្សា' : 'Tuition Invoices'}
            </h3>
            {invoices.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {isKm ? 'មិនទាន់មានវិក្កយបត្រទេ។' : 'No tuition invoices found.'}
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <tr>
                      <th className="py-2.5 px-3">{isKm ? 'លេខវិក្កយបត្រ' : 'Invoice #'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'ថ្ងៃផុតកំណត់' : 'Due Date'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'សរុប' : 'Total'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'បានបង់' : 'Paid'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'នៅសល់' : 'Balance'}</th>
                      <th className="py-2.5 px-3">{isKm ? 'ស្ថានភាព' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoices.map((inv) => (
                      <tr key={inv._id}>
                        <td className="py-2.5 px-3 font-mono font-bold text-[#0a2558]">{inv.invoiceCode}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">{inv.dueDate || '—'}</td>
                        <td className="py-2.5 px-3 font-mono font-semibold">${inv.totalUsd.toFixed(2)}</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-700">${inv.paidUsd.toFixed(2)}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-rose-600">${inv.balanceUsd.toFixed(2)}</td>
                        <td className="py-2.5 px-3">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full font-bold capitalize ${STATUS_BADGE[inv.status] || 'bg-slate-100 text-slate-700'}`}>
                            {inv.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'certificates' && (
          <div className="space-y-4">
            <h3 className="text-base font-extrabold text-[#0a2558]">
              {isKm ? 'វិញ្ញាបនបត្រដែលបានចេញ' : 'Issued Certificates'}
            </h3>
            {certificates.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {isKm ? 'មិនទាន់មានវិញ្ញាបនបត្រទេ។' : 'No certificates issued yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {certificates.map((c) => (
                  <div key={c._id} className="rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3 bg-slate-50/50">
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[#0a2558] truncate">{t(c.title, lang)}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">{c.certificateCode}</div>
                      {c.subject && <div className="text-xs text-slate-600 mt-1">{t(c.subject, lang)}</div>}
                    </div>
                    <Link
                      href={`/verify?code=${encodeURIComponent(c.verificationCode || c.certificateCode)}`}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold shrink-0"
                    >
                      {isKm ? 'ផ្ទៀងផ្ទាត់' : 'Verify'} <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'leave' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleLeaveSubmit} className="space-y-3">
              <h3 className="text-base font-extrabold text-[#0a2558]">
                {isKm ? 'ដាក់សំណើសុំច្បាប់ឈប់សម្រាក' : 'Submit Student Leave Request'}
              </h3>
              {leaveMsg.text && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                    leaveMsg.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {leaveMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                  <span>{leaveMsg.text}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{isKm ? 'ប្រភេទសុំច្បាប់' : 'Leave Type'}</label>
                <select
                  value={leaveForm.leaveType}
                  onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="sick">{isKm ? 'ឈឺ (Sick)' : 'Sick Leave'}</option>
                  <option value="family">{isKm ? 'ធុរៈគ្រួសារ (Family)' : 'Family Matter'}</option>
                  <option value="personal">{isKm ? 'ផ្ទាល់ខ្លួន (Personal)' : 'Personal'}</option>
                  <option value="other">{isKm ? 'ផ្សេងៗ (Other)' : 'Other'}</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{isKm ? 'ចាប់ពីថ្ងៃ' : 'Start Date'}</label>
                  <input
                    type="date"
                    value={leaveForm.startDate}
                    onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{isKm ? 'ដល់ថ្ងៃ' : 'End Date'}</label>
                  <input
                    type="date"
                    value={leaveForm.endDate}
                    onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{isKm ? 'មូលហេតុ' : 'Reason'}</label>
                <textarea
                  rows={3}
                  value={leaveForm.reason}
                  onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                  placeholder={isKm ? 'សូមបញ្ជាក់មូលហេតុឈប់សម្រាក...' : 'Explain the reason for absence...'}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submittingLeave}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-extrabold transition cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                {submittingLeave ? (isKm ? 'កំពុងផ្ញើ...' : 'Submitting...') : (isKm ? 'ផ្ញើសំណើសុំច្បាប់' : 'Submit Leave Request')}
              </button>
            </form>

            <div className="space-y-3">
              <h3 className="text-base font-extrabold text-[#0a2558]">
                {isKm ? 'ប្រវត្តិសុំច្បាប់' : 'Leave Request History'}
              </h3>
              {leaves.length === 0 ? (
                <p className="text-xs text-slate-500 py-6">
                  {isKm ? 'មិនទាន់មានប្រវត្តិសុំច្បាប់ទេ។' : 'No leave requests submitted yet.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {leaves.map((lv) => (
                    <div key={lv._id} className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-slate-800">
                          {lv.startDate} → {lv.endDate} ({lv.daysCount}d)
                        </span>
                        <span className={`px-2 py-0.5 rounded-full font-bold capitalize ${STATUS_BADGE[lv.status] || 'bg-slate-100 text-slate-700'}`}>
                          {lv.status}
                        </span>
                      </div>
                      <p className="text-slate-600">{lv.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
