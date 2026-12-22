'use client';

import { useEffect, useState } from 'react';
import {
  FileCheck2,
  Plus,
  SquarePen,
  Trash2,
  Printer,
  X,
  CheckCircle2,
  Ban,
  Clock,
  MapPin,
  Phone,
  Mail,
  Globe,
  Award,
  Download,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ConfirmModal, LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch, getApiBase, resolveMediaUrl } from '@/lib/api';
import { downloadWorkConfirmationPdf } from '@/lib/workConfirmationPdf';
import { useToast } from '@/context/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';

const PURPOSE_LABELS = {
  bank_loan: 'Bank Loan / Finance',
  visa: 'Visa Application',
  government: 'Government / Official',
  general: 'General Confirmation',
  other: 'Other',
};

const EMP_LABELS = {
  full_time: 'Full-Time',
  part_time: 'Part-Time',
  contract: 'Contract',
  volunteer: 'Volunteer',
};

const INITIAL = {
  teacherId: '',
  branchId: '',
  purpose: 'general',
  purposeNote: '',
  startDate: '',
  positionLabel: { en: '', km: '' },
  employmentType: 'full_time',
  includeSalary: false,
  monthlySalaryUsd: 0,
  issueDate: new Date().toISOString().slice(0, 10),
  validUntil: '',
  signatoryName: 'School Director',
  signatoryTitle: { en: 'Director', km: 'នាយកសាលា' },
  bodyText: {
    en: 'This letter certifies that the individual named above is currently employed in good standing with our institution.',
    km: 'លិខិតនេះបញ្ជាក់ថា បុគ្គលិកដែលមានឈ្មោះខាងលើ កំពុងបំពេញការងារយ៉ាងសកម្ម និងមានសុជីវធម៌ល្អនៅក្នុងស្ថាប័នរបស់យើង។',
  },
  status: 'issued',
};

export default function WorkConfirmationsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [schoolSettings, setSchoolSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('admin_branch_id') || '';
    return '';
  });

  const [form, setForm] = useState(INITIAL);
  const [signatoryMode, setSignatoryMode] = useState('custom');
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const handleDownloadPdf = async (doc) => {
    if (!doc) return;
    setDownloading(true);
    try {
      const safeName = (doc.teacherId?.fullName?.en || 'teacher').replace(/[^a-zA-Z0-9]+/g, '-');
      await downloadWorkConfirmationPdf({
        doc,
        schoolSettings,
        purposeLabel: PURPOSE_LABELS[doc.purpose] || 'official',
        employmentLabel: EMP_LABELS[doc.employmentType] || doc.employmentType,
        filename: `${doc.referenceCode}-${safeName}.pdf`,
      });
      toast.success('Work confirmation PDF downloaded');
    } catch (err) {
      toast.error(err.message || 'Failed to download PDF');
    } finally {
      setDownloading(false);
    }
  };

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ limit: '100' });
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim());
      if (statusFilter) qs.set('status', statusFilter);
      if (branchFilter) qs.set('branchId', branchFilter);
      const wcRes = await adminFetch(`/admin/school/work-confirmations?${qs.toString()}`);
      setItems(wcRes.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load work confirmations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      adminFetch('/admin/school/teachers?limit=200'),
      adminFetch('/admin/school/branches?limit=100'),
    ])
      .then(([tRes, bRes]) => {
        setTeachers(tRes.data || []);
        setBranches(bRes.data || []);
      })
      .catch(() => {});
    fetch(`${getApiBase()}/public/settings`)
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (s?.data) setSchoolSettings(s.data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onBranch = (e) => setBranchFilter(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  useEffect(() => {
    load();
  }, [statusFilter, branchFilter, debouncedSearch]);

  const handleTeacherChange = (teacherId) => {
    const t = teachers.find((x) => x._id === teacherId);
    setForm((prev) => ({
      ...prev,
      teacherId,
      positionLabel: t?.position ? { en: t.position.en || '', km: t.position.km || '' } : prev.positionLabel,
      monthlySalaryUsd: t?.salaryUsd ?? prev.monthlySalaryUsd,
    }));
  };

  const applyBranchSignatory = (branchIdVal, nextForm = form) => {
    const b = branches.find((x) => x._id === branchIdVal);
    if (!b) return nextForm;
    const mgr = b.managerId;
    return {
      ...nextForm,
      branchId: branchIdVal,
      signatoryName: mgr?.fullName?.en || b.name?.en || nextForm.signatoryName,
      signatoryTitle: {
        en: mgr?.position?.en || 'Branch Director',
        km: mgr?.position?.km || 'នាយកសាខា',
      },
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.teacherId) {
      toast.error('Please select a teacher / staff member');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        startDate: form.startDate || null,
        validUntil: form.validUntil || null,
        branchId: form.branchId || null,
      };
      if (editingId) {
        await adminFetch(`/admin/school/work-confirmations/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success('Work confirmation updated');
      } else {
        await adminFetch('/admin/school/work-confirmations', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Work confirmation letter issued');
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

  const updateStatus = async (doc, status) => {
    try {
      await adminFetch(`/admin/school/work-confirmations/${doc._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast.success(`Marked as ${status}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePrintLetter = () => {
    const src = document.querySelector('.print-wc-letter');
    if (!src) {
      window.print();
      return;
    }
    document.getElementById('wc-direct-print-root')?.remove();
    document.getElementById('wc-print-style')?.remove();

    const portal = document.createElement('div');
    portal.id = 'wc-direct-print-root';
    const clone = src.cloneNode(true);
    clone.style.width = '297mm';
    clone.style.height = '210mm';
    clone.style.maxWidth = '297mm';
    clone.style.maxHeight = '210mm';
    clone.style.margin = '0';
    clone.style.borderRadius = '0';
    clone.style.boxShadow = 'none';
    portal.appendChild(clone);
    document.body.appendChild(portal);

    const style = document.createElement('style');
    style.id = 'wc-print-style';
    style.textContent = `
      @page { size: A4 landscape; margin: 0 !important; }
      @media print {
        html, body {
          width: 297mm !important;
          height: 210mm !important;
          margin: 0 !important;
          padding: 0 !important;
          overflow: hidden !important;
          background: #ffffff !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body.printing-wc > *:not(#wc-direct-print-root) { display: none !important; }
        #wc-direct-print-root {
          display: block !important;
          position: static !important;
          width: 297mm !important;
          height: 210mm !important;
          overflow: hidden !important;
        }
        #wc-direct-print-root .print-wc-letter,
        #wc-direct-print-root .print-wc-letter * {
          visibility: visible !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #wc-direct-print-root .print-wc-letter {
          position: relative !important;
          inset: auto !important;
          width: 297mm !important;
          height: 210mm !important;
          max-width: 297mm !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          border: none !important;
          margin: 0 !important;
          overflow: hidden !important;
          page-break-after: avoid !important;
          break-after: avoid !important;
        }
      }
    `;
    document.head.appendChild(style);
    document.body.classList.add('printing-wc');
    const cleanup = () => {
      document.body.classList.remove('printing-wc');
      portal.remove();
      style.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  const inputCls = (invalid) =>
    `w-full rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 transition ${
      invalid ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
    }`;

  return (
    <AdminShell
      title="Work Confirmation Letters"
      subtitle="Issue, approve, revoke, and print official EN/KM employment confirmation letters for teachers & staff"
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Work Confirmation' : 'Issue Work Confirmation'}</h2>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Teacher / Staff <span className="text-rose-500">*</span></label>
            <select value={form.teacherId} onChange={(e) => handleTeacherChange(e.target.value)} className={`${inputCls(showErrors && !form.teacherId)} bg-white`}>
              <option value="">-- Select Teacher / Staff --</option>
              {teachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.fullName?.en || t.staffCode} ({t.staffCode})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Purpose</label>
              <select value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
                {Object.entries(PURPOSE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Employment Type</label>
              <select value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
                {Object.entries(EMP_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Position (EN)</label>
              <input value={form.positionLabel.en} onChange={(e) => setForm({ ...form, positionLabel: { ...form.positionLabel, en: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Start Date</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Branch</label>
              <select
                value={form.branchId}
                onChange={(e) => {
                  const val = e.target.value;
                  if (signatoryMode === 'branch' && val) setForm((prev) => applyBranchSignatory(val, prev));
                  else setForm({ ...form, branchId: val });
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                <option value="">Main / Default</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>{b.name?.en || b.code}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Issue Date</label>
              <input type="date" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={form.includeSalary} onChange={(e) => setForm({ ...form, includeSalary: e.target.checked })} />
              Include monthly salary on letter
            </label>
            {form.includeSalary && (
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Monthly Salary (USD)</label>
                <input type="number" min="0" value={form.monthlySalaryUsd} onChange={(e) => setForm({ ...form, monthlySalaryUsd: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
              </div>
            )}
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-700">Signatory</label>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setSignatoryMode('branch');
                    const id = form.branchId || branches.find((b) => b.isMain)?._id || branches[0]?._id;
                    if (id) setForm((prev) => applyBranchSignatory(id, prev));
                  }}
                  className={`px-2 py-0.5 rounded-md cursor-pointer ${signatoryMode === 'branch' ? 'bg-[#0a2558] text-white' : 'text-slate-600'}`}
                >
                  From Branch
                </button>
                <button
                  type="button"
                  onClick={() => setSignatoryMode('custom')}
                  className={`px-2 py-0.5 rounded-md cursor-pointer ${signatoryMode === 'custom' ? 'bg-[#0a2558] text-white' : 'text-slate-600'}`}
                >
                  Custom
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Name" value={form.signatoryName} onChange={(e) => setForm({ ...form, signatoryName: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
              <input placeholder="Title" value={form.signatoryTitle.en} onChange={(e) => setForm({ ...form, signatoryTitle: { ...form.signatoryTitle, en: e.target.value } })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Letter Body (EN)</label>
            <textarea rows={2} value={form.bodyText.en} onChange={(e) => setForm({ ...form, bodyText: { ...form.bodyText, en: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Letter Body (KM)</label>
            <textarea rows={2} value={form.bodyText.km} onChange={(e) => setForm({ ...form, bodyText: { ...form.bodyText, km: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-khmer" />
          </div>
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Issue Letter'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); setShowErrors(false); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex gap-2 flex-1">
              <input
                placeholder="Search ref code, purpose..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') load(); }}
                className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                <option value="">All Status</option>
                <option value="issued">Issued</option>
                <option value="draft">Draft</option>
                <option value="revoked">Revoked</option>
              </select>
            </div>
            <span className="text-xs font-semibold text-slate-500">{items.length} letter(s)</span>
          </div>

          {loading ? (
            <LoadingSkeleton rows={4} />
          ) : items.length === 0 ? (
            <EmptyState title="No work confirmations yet" message="Issue an employment confirmation letter for a teacher on the left." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[650px] text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                    <th className="py-3 px-3">Reference</th>
                    <th className="py-3 px-3">Teacher / Staff</th>
                    <th className="py-3 px-3">Purpose / Type</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((doc) => (
                    <tr key={doc._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <div className="font-mono text-xs font-bold text-[#0a2558]">{doc.referenceCode}</div>
                        <div className="text-[10px] text-slate-500">{doc.issueDate ? String(doc.issueDate).slice(0, 10) : '—'}</div>
                      </td>
                      <td className="py-3 px-3 text-xs">
                        <div className="font-semibold text-slate-900">{doc.teacherId?.fullName?.en || '—'}</div>
                        <div className="text-[11px] text-slate-500">{doc.positionLabel?.en || doc.teacherId?.position?.en || 'Staff'}</div>
                      </td>
                      <td className="py-3 px-3 text-xs">
                        <div className="font-semibold text-slate-700">{PURPOSE_LABELS[doc.purpose] || doc.purpose}</div>
                        <div className="text-[10px] text-slate-500">
                          {EMP_LABELS[doc.employmentType] || doc.employmentType}
                          {doc.includeSalary ? ` • Salary: $${doc.monthlySalaryUsd}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => updateStatus(doc, doc.status === 'issued' ? 'revoked' : 'issued')}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            doc.status === 'issued'
                              ? 'bg-emerald-100 text-emerald-700'
                              : doc.status === 'draft'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {doc.status === 'issued' ? <CheckCircle2 className="w-3 h-3" /> : doc.status === 'draft' ? <Clock className="w-3 h-3" /> : <Ban className="w-3 h-3" />}
                          {doc.status}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" title="Download PDF" onClick={() => handleDownloadPdf(doc)} className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700">
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" title="Preview & Print" onClick={() => setPreviewDoc(doc)} className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700">
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(doc._id);
                              setForm({
                                teacherId: doc.teacherId?._id || doc.teacherId || '',
                                branchId: doc.branchId?._id || doc.branchId || '',
                                purpose: doc.purpose || 'general',
                                purposeNote: doc.purposeNote || '',
                                startDate: doc.startDate ? String(doc.startDate).slice(0, 10) : '',
                                positionLabel: doc.positionLabel || { en: '', km: '' },
                                employmentType: doc.employmentType || 'full_time',
                                includeSalary: Boolean(doc.includeSalary),
                                monthlySalaryUsd: doc.monthlySalaryUsd ?? 0,
                                issueDate: doc.issueDate ? String(doc.issueDate).slice(0, 10) : '',
                                validUntil: doc.validUntil ? String(doc.validUntil).slice(0, 10) : '',
                                signatoryName: doc.signatoryName || '',
                                signatoryTitle: doc.signatoryTitle || { en: 'Director', km: 'នាយកសាលា' },
                                bodyText: doc.bodyText || INITIAL.bodyText,
                                status: doc.status || 'issued',
                              });
                            }}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                          >
                            <SquarePen className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(doc)} className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600">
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
      </div>

      {/* Printable Work Confirmation Letter Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setPreviewDoc(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between print:hidden sticky top-0 bg-white z-30">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <FileCheck2 className="w-4 h-4 text-[#0a2558]" /> Work Confirmation ({previewDoc.referenceCode})
              </div>
              <div className="flex items-center gap-2">
                <button type="button" disabled={downloading} onClick={() => handleDownloadPdf(previewDoc)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-60">
                  <Download className="w-3.5 h-3.5" /> {downloading ? 'Generating...' : 'Download PDF'}
                </button>
                <button type="button" onClick={handlePrintLetter} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold">
                  <Printer className="w-3.5 h-3.5" /> Print A4 Letter
                </button>
                <button type="button" onClick={() => setPreviewDoc(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
            </div>
            <div className="p-5 bg-slate-200/80 print:p-0 print:bg-white overflow-x-auto">
              {(() => {
                const schoolNameEn = previewDoc.branchId?.name?.en || schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap';
                const schoolNameKm = previewDoc.branchId?.name?.km || schoolSettings?.schoolName?.km || '';
                const tagline = schoolSettings?.tagline?.en || 'Learn • Code • Innovate';
                const logoUrl = previewDoc.branchId?.logoUrl || schoolSettings?.logoUrl || '';
                const addressEn = previewDoc.branchId?.address?.en || schoolSettings?.address?.en || 'Phnom Penh, Cambodia';
                const phone = previewDoc.branchId?.phone || schoolSettings?.phone || '';
                const email = previewDoc.branchId?.email || schoolSettings?.email || '';
                const website = schoolSettings?.websiteUrl || '';
                const issueStr = previewDoc.issueDate
                  ? new Date(previewDoc.issueDate).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
                  : '—';
                const startStr = previewDoc.startDate
                  ? new Date(previewDoc.startDate).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
                  : '';
                const teacherName = previewDoc.teacherId?.fullName?.en || 'Teacher Name';
                const positionEn = previewDoc.positionLabel?.en || previewDoc.teacherId?.position?.en || 'Teacher';

                return (
                  <div className="print-wc-letter relative mx-auto w-full max-w-[920px] aspect-[1.414/1] bg-gradient-to-br from-white via-[#f9fbff] to-[#eef4fc] rounded-lg overflow-hidden shadow-xl select-none text-slate-800">
                    {/* Top-left Navy & Gold Ribbon */}
                    <svg viewBox="0 0 320 200" className="absolute top-0 left-0 w-[26%] pointer-events-none" preserveAspectRatio="none">
                      <path d="M0,0 L280,0 C180,22 85,90 0,195 Z" fill="#0a2558" />
                      <path d="M0,0 L230,0 C140,20 65,78 0,165 Z" fill="#133a7a" opacity="0.55" />
                      <path d="M0,172 C80,82 170,25 270,0 L292,0 C182,30 90,94 0,194 Z" fill="#d4af37" />
                    </svg>

                    {/* Bottom-right Navy & Gold Ribbon */}
                    <svg viewBox="0 0 420 180" className="absolute bottom-0 right-0 w-[52%] pointer-events-none" preserveAspectRatio="none">
                      <path d="M420,180 L0,180 C150,160 280,108 420,10 Z" fill="#0a2558" />
                      <path d="M420,180 L90,180 C215,155 320,108 420,38 Z" fill="#133a7a" opacity="0.55" />
                      <path d="M420,24 C290,115 160,162 20,180 L0,180 C150,158 282,105 420,8 Z" fill="#d4af37" />
                    </svg>
                    <div className="absolute bottom-3.5 right-6 z-20 text-white/95 text-xs font-extrabold italic tracking-wide">
                      Build a Smarter Future
                    </div>

                    {/* School Logo Watermark on right */}
                    {logoUrl && (
                      <div className="absolute right-10 top-1/2 -translate-y-1/2 opacity-[0.07] pointer-events-none">
                        <img
                          src={resolveMediaUrl(logoUrl)}
                          alt=""
                          className="w-60 h-60 object-contain rounded-3xl grayscale"
                        />
                      </div>
                    )}

                    <div className="relative z-10 h-full flex flex-col justify-between px-12 py-8">
                      {/* Header: Logo + School Name (left) | Contact Stack (right) */}
                      <div className="flex items-center justify-between gap-6 pl-16">
                        <div className="flex items-center gap-4">
                          {logoUrl ? (
                            <img src={resolveMediaUrl(logoUrl)} alt={schoolNameEn} className="w-16 h-16 object-contain rounded-xl bg-white p-1 border border-slate-200 shadow-xs" />
                          ) : (
                            <div className="w-16 h-16 rounded-xl bg-[#0a2558] text-[#f5d061] flex items-center justify-center border border-[#d4af37]">
                              <Award className="w-9 h-9" />
                            </div>
                          )}
                          <div className="h-14 w-[2px] bg-[#0a2558]/80" />
                          <div>
                            <div className="text-2xl font-black tracking-tight text-[#0a2558] leading-tight">{schoolNameEn}</div>
                            {schoolNameKm && <div className="text-xs font-bold text-[#133a7a] font-khmer">{schoolNameKm}</div>}
                            <div className="text-[11px] font-semibold italic text-[#0a2558]/75 mt-0.5">— {tagline} —</div>
                          </div>
                        </div>

                        <div className="space-y-1.5 text-[11px] text-slate-700 shrink-0">
                          {addressEn && (
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-[#0a2558] text-white flex items-center justify-center shrink-0"><MapPin className="w-2.5 h-2.5" /></span>
                              <span className="max-w-[200px] truncate">{addressEn}</span>
                            </div>
                          )}
                          {phone && (
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-[#0a2558] text-white flex items-center justify-center shrink-0"><Phone className="w-2.5 h-2.5" /></span>
                              <span>{phone}</span>
                            </div>
                          )}
                          {email && (
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-[#0a2558] text-white flex items-center justify-center shrink-0"><Mail className="w-2.5 h-2.5" /></span>
                              <span>{email}</span>
                            </div>
                          )}
                          {website && (
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-[#0a2558] text-white flex items-center justify-center shrink-0"><Globe className="w-2.5 h-2.5" /></span>
                              <span className="max-w-[200px] truncate">{website}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Gold-Rimmed Navy Ribbon Banner */}
                      <div className="flex items-center gap-0 my-1">
                        <span className="h-[2px] flex-1 bg-gradient-to-r from-transparent via-[#d4af37] to-[#d4af37]" />
                        <div
                          className="px-10 py-2 rounded-full text-white font-serif font-extrabold text-2xl shadow-md tracking-wide whitespace-nowrap"
                          style={{
                            background: 'linear-gradient(135deg, #0a2558 0%, #154296 55%, #0a2558 100%)',
                            border: '2px solid #d4af37',
                          }}
                        >
                          Work Confirmation Letter
                        </div>
                        <span className="h-[2px] flex-1 bg-gradient-to-l from-transparent via-[#d4af37] to-[#d4af37]" />
                      </div>

                      {/* Formal Body */}
                      <div className="space-y-3 text-[13.5px] leading-relaxed font-serif text-slate-800 max-w-[82%]">
                        <div className="flex items-center justify-between text-xs font-sans text-slate-600">
                          <span>Date: <strong className="text-[#0a2558]">{issueStr}</strong></span>
                          <span className="font-mono font-bold text-[#0a2558]">Ref: {previewDoc.referenceCode}</span>
                        </div>
                        <p className="font-bold text-[#0a2558] text-base">To Whom It May Concern,</p>
                        <p>
                          This is to confirm that <strong className="text-[#0a2558]">{teacherName}</strong>
                          {previewDoc.teacherId?.staffCode ? ` (ID: ${previewDoc.teacherId.staffCode})` : ''} has been employed at{' '}
                          <strong className="text-[#0a2558]">{schoolNameEn}</strong> as a{' '}
                          <strong className="text-[#0a2558]">{positionEn}</strong> ({EMP_LABELS[previewDoc.employmentType] || previewDoc.employmentType})
                          {startStr ? <> since <strong>{startStr}</strong></> : ''}.
                        </p>
                        <p>{previewDoc.bodyText?.en || INITIAL.bodyText.en}</p>
                        {previewDoc.includeSalary && (
                          <p className="font-sans text-xs bg-blue-50/80 border border-blue-200 rounded-lg px-3 py-1.5 inline-block">
                            Gross Monthly Salary: <strong className="text-[#0a2558]">${previewDoc.monthlySalaryUsd} USD / month</strong>
                          </p>
                        )}
                        <p>
                          This letter is issued upon request for{' '}
                          <strong>{PURPOSE_LABELS[previewDoc.purpose] || 'official'}</strong> purposes.
                        </p>
                        {previewDoc.bodyText?.km && (
                          <p className="text-[11px] font-khmer text-slate-500 leading-relaxed">{previewDoc.bodyText.km}</p>
                        )}
                      </div>

                      {/* Footer: Signature (left) + Gold Seal Medallion (center) */}
                      <div className="flex items-end justify-start gap-20 pt-2">
                        <div className="w-60">
                          <div className="text-xs font-serif font-bold text-slate-700 mb-9">Sincerely yours,</div>
                          <div className="border-t-2 border-[#d4af37] pt-1.5">
                            <div className="text-sm font-extrabold text-[#0a2558]">{previewDoc.signatoryName || 'School Director'}</div>
                            <div className="text-[11px] text-slate-600">{previewDoc.signatoryTitle?.en || 'Director'}</div>
                            <div className="text-[11px] text-slate-600">{schoolNameEn}</div>
                          </div>
                        </div>

                        {/* Metallic Gold Scalloped Seal */}
                        <div className="relative w-24 h-24 flex items-center justify-center shrink-0 mb-1">
                          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full drop-shadow-md">
                            <defs>
                              <radialGradient id="wcSealOuter" cx="35%" cy="30%" r="70%">
                                <stop offset="0%" stopColor="#fff3b0" />
                                <stop offset="50%" stopColor="#d4af37" />
                                <stop offset="100%" stopColor="#8f6510" />
                              </radialGradient>
                            </defs>
                            <path
                              d="M60,4 L67,12 L77,7 L82,17 L93,15 L95,26 L106,27 L104,38 L114,43 L109,53 L116,60 L109,67 L114,77 L104,82 L106,93 L95,95 L93,106 L82,104 L77,114 L67,109 L60,116 L53,109 L43,114 L38,104 L27,106 L25,95 L14,93 L16,82 L6,77 L11,67 L4,60 L11,53 L6,43 L16,38 L14,27 L25,26 L27,15 L38,17 L43,7 L53,12 Z"
                              fill="url(#wcSealOuter)"
                              stroke="#8f6510"
                              strokeWidth="1"
                            />
                            <circle cx="60" cy="60" r="41" fill="none" stroke="#fff3b0" strokeWidth="1.5" />
                            <circle cx="60" cy="60" r="36" fill="none" stroke="#8f6510" strokeWidth="0.8" strokeDasharray="2 2" />
                          </svg>
                          <div className="relative z-10 flex flex-col items-center justify-center text-center px-3">
                            {logoUrl ? (
                              <img src={resolveMediaUrl(logoUrl)} alt="" className="w-6 h-6 object-contain rounded-full bg-white p-0.5 mb-0.5" />
                            ) : (
                              <Award className="w-5 h-5 text-[#0a2558] mb-0.5" />
                            )}
                            <span className="text-[6.5px] font-black uppercase leading-tight text-[#0a2558] line-clamp-2 max-w-[58px]">
                              {schoolNameEn}
                            </span>
                            <span className="text-[6.5px] text-[#0a2558] mt-0.5 tracking-widest">★★★</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Work Confirmation"
        message={`Delete letter "${deleteTarget?.referenceCode}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/school/work-confirmations/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Work confirmation deleted');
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
