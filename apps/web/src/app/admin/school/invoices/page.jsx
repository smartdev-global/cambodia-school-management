'use client';

import { useEffect, useState } from 'react';
import {
  Receipt,
  Plus,
  DollarSign,
  Printer,
  Download,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  X,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { SearchableStudentSelect } from '@/components/admin/SearchableStudentSelect';
import { InvoiceDocument } from '@/components/admin/InvoiceDocument';
import { StatusBadge, ConfirmModal, LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch, getApiBase, resolveMediaUrl } from '@/lib/api';
import { downloadInvoicePdf, PAPER_SIZES } from '@/lib/invoicePdf';
import { downloadCsv } from '@/lib/csvExport';
import { useToast } from '@/context/ToastContext';

const PAYMENT_METHODS = [
  ['aba_bank', 'ABA Bank'],
  ['bakong_khqr', 'Bakong KHQR'],
  ['wing', 'Wing'],
  ['acleda', 'ACLEDA'],
  ['cash', 'Cash'],
  ['card', 'Card'],
  ['other', 'Other'],
];

const formatUsd = (v) => {
  const n = Number(v) || 0;
  return `$${n.toLocaleString(undefined, { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
};

export default function TuitionInvoicesPage() {
  const { toast } = useToast();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );

  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState(null);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [schoolSettings, setSchoolSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [payTarget, setPayTarget] = useState(null);
  const [receiptTarget, setReceiptTarget] = useState(null);
  const [docMode, setDocMode] = useState('invoice'); // 'invoice' | 'receipt'
  const [paperSize, setPaperSize] = useState('A4'); // 'A4' | 'A5' | 'custom'
  const [customWMm, setCustomWMm] = useState(148);
  const [customHMm, setCustomHMm] = useState(210);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Forms
  const [createForm, setCreateForm] = useState({
    studentId: '',
    subjectId: '',
    dueDate: `${new Date().toISOString().slice(0, 7)}-10`,
    itemLabel: '',
    feeType: 'monthly',
    amountUsd: 0,
    discountType: 'fixed',
    discountValue: 0,
    notes: '',
  });
  const [bulkAmount, setBulkAmount] = useState(100);
  const [payForm, setPayForm] = useState({
    amountUsd: 0,
    method: 'aba_bank',
    paidAt: new Date().toISOString().slice(0, 10),
    referenceNo: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadRefs = async () => {
    try {
      const stQs = new URLSearchParams({ limit: '250' });
      if (branchFilter) stQs.set('branchId', branchFilter);
      const [stRes, optRes] = await Promise.all([
        adminFetch(`/admin/school/students?${stQs.toString()}`),
        adminFetch('/admin/school/academics/options').catch(() => ({ data: { subjects: [] } })),
      ]);
      setStudents(stRes.data || []);
      setSubjects(optRes?.data?.subjects || []);
    } catch {
      // handled by main load error banner
    }
  };

  useEffect(() => {
    fetch(`${getApiBase()}/public/settings`)
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (s?.data) setSchoolSettings(s.data); })
      .catch(() => {});
  }, []);

  useEffect(() => { loadRefs(); }, [branchFilter]);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ month, limit: '200' });
      const sumQs = new URLSearchParams({ month });
      if (branchFilter) {
        qs.set('branchId', branchFilter);
        sumQs.set('branchId', branchFilter);
      }
      if (statusFilter) qs.set('status', statusFilter);
      if (debouncedSearch) qs.set('search', debouncedSearch);

      const [invRes, sumRes] = await Promise.all([
        adminFetch(`/admin/school/invoices?${qs.toString()}`),
        adminFetch(`/admin/school/invoices/summary?${sumQs.toString()}`),
      ]);
      setInvoices(invRes.data || []);
      setSummary(sumRes.data || null);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load tuition invoices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const onBranch = (e) => setBranchFilter(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  useEffect(() => { load(); }, [month, branchFilter, statusFilter, debouncedSearch]);

  const computeSubjectFee = (sb, feeType) => {
    if (!sb) return 0;
    if (feeType === 'course') return Number(sb.courseFeeUsd || sb.monthlyFeeUsd || 0);
    if (feeType === 'semester') return Number(sb.semesterFeeUsd || sb.monthlyFeeUsd || 0);
    return Number(sb.monthlyFeeUsd || sb.courseFeeUsd || 0);
  };

  const computeStudentCoursePrice = (student, feeType, selectedSubjectId = '') => {
    if (selectedSubjectId) {
      const sb = subjects.find((x) => String(x._id) === String(selectedSubjectId));
      if (sb) {
        return {
          amount: computeSubjectFee(sb, feeType),
          label: sb.name?.en || sb.code || `Tuition (${month})`,
        };
      }
    }
    if (!student) return { amount: 0, label: '' };
    const stSubjects = (student.subjectIds || []).filter((s) => s && typeof s === 'object');
    const sumFor = (key) => stSubjects.reduce((sum, sb) => sum + (Number(sb?.[key]) || 0), 0);
    const label = stSubjects.length > 0
      ? stSubjects.map((sb) => sb.name?.en || sb.code).join(', ')
      : `Monthly Tuition (${month})`;

    if (feeType === 'course' && sumFor('courseFeeUsd') > 0) return { amount: sumFor('courseFeeUsd'), label };
    if (feeType === 'semester' && sumFor('semesterFeeUsd') > 0) return { amount: sumFor('semesterFeeUsd'), label };
    if (feeType === 'monthly' && sumFor('monthlyFeeUsd') > 0) return { amount: sumFor('monthlyFeeUsd'), label };

    // Fallback to student's saved tuition fee
    const fallback = Number(student.finalTuitionFeeUsd || student.tuitionFeeUsd || 0);
    return { amount: fallback, label };
  };

  const rawCreateAmount = Math.max(Number(createForm.amountUsd) || 0, 0);
  const rawCreateDiscVal = Number(createForm.discountValue);
  const isPercentDiscount = createForm.discountType === 'percentage';
  const discountInvalidMsg =
    Number.isNaN(rawCreateDiscVal) || rawCreateDiscVal < 0
      ? 'Discount cannot be negative'
      : isPercentDiscount && rawCreateDiscVal > 100
        ? 'Discount % cannot exceed 100%'
        : !isPercentDiscount && rawCreateDiscVal > rawCreateAmount
          ? `Discount USD cannot exceed ${formatUsd(rawCreateAmount)}`
          : '';
  const computedDiscountUsd = discountInvalidMsg
    ? 0
    : isPercentDiscount
      ? Math.round(((rawCreateAmount * (rawCreateDiscVal || 0)) / 100) * 100) / 100
      : Math.min(Math.round((rawCreateDiscVal || 0) * 100) / 100, rawCreateAmount);
  const computedFinalTotal = Math.max(Math.round((rawCreateAmount - computedDiscountUsd) * 100) / 100, 0);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!createForm.studentId || Number(createForm.amountUsd) <= 0) {
      toast.error('Please select a student and enter an amount greater than $0');
      return;
    }
    if (discountInvalidMsg) {
      toast.error(discountInvalidMsg);
      return;
    }
    setSaving(true);
    try {
      await adminFetch('/admin/school/invoices', {
        method: 'POST',
        body: JSON.stringify({
          studentId: createForm.studentId,
          subjectId: createForm.subjectId || null,
          billingMonth: month,
          dueDate: createForm.dueDate,
          items: [{
            label: createForm.itemLabel || 'Monthly Tuition Fee',
            feeType: createForm.feeType || 'monthly',
            amountUsd: Number(createForm.amountUsd),
          }],
          discountType: createForm.discountType || 'fixed',
          discountValue: Number(createForm.discountValue) || 0,
          discountUsd: computedDiscountUsd,
          notes: createForm.notes,
        }),
      });
      toast.success('Invoice created');
      setCreateOpen(false);
      setCreateForm({
        studentId: '',
        subjectId: '',
        dueDate: `${month}-10`,
        itemLabel: '',
        feeType: 'monthly',
        amountUsd: 0,
        discountType: 'fixed',
        discountValue: 0,
        notes: '',
      });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBulkGenerate = async () => {
    setSaving(true);
    try {
      const res = await adminFetch('/admin/school/invoices/bulk-generate', {
        method: 'POST',
        body: JSON.stringify({
          billingMonth: month,
          dueDate: `${month}-10`,
          branchId: branchFilter || undefined,
          defaultAmountUsd: Number(bulkAmount) || 0,
        }),
      });
      toast.success(res.message || 'Invoices generated');
      setBulkOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payTarget || Number(payForm.amountUsd) <= 0) {
      toast.error('Enter a valid payment amount');
      return;
    }
    setSaving(true);
    try {
      await adminFetch(`/admin/school/invoices/${payTarget._id}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          amountUsd: Number(payForm.amountUsd),
          method: payForm.method,
          paidAt: payForm.paidAt,
          referenceNo: payForm.referenceNo,
          notes: payForm.notes,
        }),
      });
      toast.success('Payment recorded & synced to Income & Expense!');
      setPayTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const getActivePaperMm = () => {
    if (paperSize === 'custom') {
      return {
        wMm: Math.max(80, Math.min(500, Number(customWMm) || 210)),
        hMm: Math.max(100, Math.min(700, Number(customHMm) || 297)),
      };
    }
    const preset = PAPER_SIZES[paperSize] || PAPER_SIZES.A4;
    return { wMm: preset.wMm, hMm: preset.hMm };
  };

  const getSchoolMeta = (inv) => ({
    nameEn: inv?.branchId?.name?.en || schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap',
    nameKm: inv?.branchId?.name?.km || schoolSettings?.schoolName?.km || 'សាលារ៉ូបូតិច អេខាដេមី សៀមរាប',
    tagline: schoolSettings?.tagline?.en || 'Learn • Code • Innovate',
    logoUrl: inv?.branchId?.logoUrl || schoolSettings?.logoUrl || '',
    phone: inv?.branchId?.phone || schoolSettings?.phone || '',
    email: inv?.branchId?.email || schoolSettings?.email || '',
    website: schoolSettings?.websiteUrl || '',
    address: inv?.branchId?.address?.en || schoolSettings?.address?.en || '',
    addressKm: inv?.branchId?.address?.km || schoolSettings?.address?.km || '',
    vattin: schoolSettings?.vattin || '',
    directorName: schoolSettings?.directorName || 'School Director',
  });

  const handleSaveNote = async () => {
    if (!receiptTarget) return;
    setSavingNote(true);
    try {
      await adminFetch(`/admin/school/invoices/${receiptTarget._id}/notes`, {
        method: 'PATCH',
        body: JSON.stringify({ notes: noteDraft }),
      });
      setReceiptTarget((prev) => (prev ? { ...prev, notes: noteDraft } : prev));
      setInvoices((prev) => prev.map((it) => (it._id === receiptTarget._id ? { ...it, notes: noteDraft } : it)));
      toast.success('Note saved to invoice');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingNote(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!receiptTarget) return;
    setDownloadingPdf(true);
    try {
      const { wMm, hMm } = getActivePaperMm();
      await downloadInvoicePdf({
        mode: docMode,
        invoice: { ...receiptTarget, notes: noteDraft },
        school: getSchoolMeta(receiptTarget),
        paperWMm: wMm,
        paperHMm: hMm,
      });
      toast.success(`Downloaded ${docMode.toUpperCase()} PDF (${wMm} × ${hMm} mm)`);
    } catch (err) {
      toast.error(err.message || 'Failed to generate PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrintReceipt = () => {
    const src = document.getElementById('tuition-receipt-printable');
    if (!src) { window.print(); return; }
    const { wMm, hMm } = getActivePaperMm();
    document.getElementById('inv-direct-print-root')?.remove();
    document.getElementById('inv-print-style')?.remove();
    const portal = document.createElement('div');
    portal.id = 'inv-direct-print-root';
    portal.appendChild(src.cloneNode(true));
    document.body.appendChild(portal);
    const style = document.createElement('style');
    style.id = 'inv-print-style';
    style.textContent = `
      @page { size: ${wMm}mm ${hMm}mm; margin: 0 !important; }
      @media print {
        html, body { width: ${wMm}mm !important; height: ${hMm}mm !important; margin: 0 !important; padding: 0 !important; background: #fff !important; overflow: hidden !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body.printing-inv > *:not(#inv-direct-print-root) { display: none !important; }
        #inv-direct-print-root { display: block !important; width: ${wMm}mm !important; height: ${hMm}mm !important; overflow: hidden !important; }
        #inv-direct-print-root * { visibility: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        #inv-direct-print-root .no-print, #inv-direct-print-root .print\\:hidden { display: none !important; }
        #inv-direct-print-root .print\\:block { display: block !important; }
      }
    `;
    document.head.appendChild(style);
    document.body.classList.add('printing-inv');
    const cleanup = () => {
      document.body.classList.remove('printing-inv');
      portal.remove();
      style.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  return (
    <AdminShell
      title="Tuition Invoices & Receipts"
      subtitle="Generate monthly tuition bills, record payments (auto-synced to Income & Expense), and print official receipts"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold" />
          <button
            type="button"
            onClick={() =>
              downloadCsv({
                filename: `invoices-${month}.csv`,
                columns: [
                  { label: 'Invoice Code', key: 'invoiceCode' },
                  { label: 'Student', value: (r) => r.studentId?.fullNameEn || '—' },
                  { label: 'Student Code', value: (r) => r.studentId?.studentCode || '—' },
                  { label: 'Fee Type', key: 'feeType' },
                  { label: 'Total (USD)', key: 'totalUsd' },
                  { label: 'Paid (USD)', key: 'paidUsd' },
                  { label: 'Balance (USD)', key: 'balanceUsd' },
                  { label: 'Status', key: 'status' },
                  { label: 'Due Date', key: 'dueDate' },
                ],
                rows: invoices,
              })
            }
            disabled={invoices.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-700 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button type="button" onClick={() => setBulkOpen(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0a2558] cursor-pointer">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Bulk Generate
          </button>
          <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> New Invoice
          </button>
        </div>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#0a2558] flex items-center justify-center"><Receipt className="w-5 h-5" /></div>
          <div><div className="text-xl font-extrabold text-[#0a2558]">{formatUsd(summary?.totalBilled)}</div><div className="text-[11px] text-slate-500">Total Billed ({summary?.count ?? 0})</div></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
          <div><div className="text-xl font-extrabold text-emerald-700">{formatUsd(summary?.totalCollected)}</div><div className="text-[11px] text-slate-500">Collected ({summary?.paidCount ?? 0} paid)</div></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center"><Clock className="w-5 h-5" /></div>
          <div><div className="text-xl font-extrabold text-amber-700">{formatUsd(summary?.totalOutstanding)}</div><div className="text-[11px] text-slate-500">Outstanding</div></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center"><AlertCircle className="w-5 h-5" /></div>
          <div><div className="text-xl font-extrabold text-rose-700">{summary?.overdueCount ?? 0}</div><div className="text-[11px] text-slate-500">Overdue Invoices</div></div>
        </div>
      </div>

      {/* Filter & Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Student ID, name, invoice code, note..."
              className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold bg-white">
              <option value="">All Status</option>
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
          <span className="text-xs font-semibold text-slate-500">{invoices.length} invoice(s)</span>
        </div>

        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : invoices.length === 0 ? (
          <EmptyState title="No invoices for this month" message="Click Bulk Generate or New Invoice to create tuition bills." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[760px] text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                  <th className="py-3 px-3">Invoice</th>
                  <th className="py-3 px-3">Student</th>
                  <th className="py-3 px-3 text-right">Total</th>
                  <th className="py-3 px-3 text-right">Paid</th>
                  <th className="py-3 px-3 text-right">Balance</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3">
                      <div className="font-mono font-bold text-[#0a2558]">{inv.invoiceCode}</div>
                      <div className="text-[10px] text-slate-500">
                        Due: {inv.dueDate}
                        {inv.subjectId?.name?.en ? ` • ${inv.subjectId.name.en}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{inv.studentId?.fullNameEn || '—'}</div>
                      <div className="text-[10px] text-slate-500">{inv.studentId?.studentCode} • {inv.gradeId?.code || inv.studentId?.gradeLevel}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-bold">
                      <div>{formatUsd(inv.totalUsd)}</div>
                      {Number(inv.discountUsd) > 0 && (
                        <div className="text-[10px] font-semibold text-emerald-700">
                          -{formatUsd(inv.discountUsd)}
                          {inv.discountType === 'percentage' && inv.discountValue > 0 ? ` (${inv.discountValue}%)` : ''}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700">{formatUsd(inv.paidUsd)}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-rose-700">{formatUsd(inv.balanceUsd)}</td>
                    <td className="py-3 px-3"><StatusBadge status={inv.status} /></td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {inv.balanceUsd > 0 && inv.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayTarget(inv);
                              setPayForm({ amountUsd: inv.balanceUsd, method: 'aba_bank', paidAt: new Date().toISOString().slice(0, 10), referenceNo: inv.invoiceCode, notes: '' });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <DollarSign className="w-3 h-3" /> Pay
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setDocMode(inv.status === 'paid' ? 'receipt' : 'invoice');
                            setNoteDraft(inv.notes || '');
                            setReceiptTarget(inv);
                          }}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 text-[#0a2558] cursor-pointer"
                          title="View, Download PDF & Print"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(inv)} className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer" title="Delete">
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

      {/* Create Invoice Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between"><h3 className="text-sm font-extrabold text-[#0a2558]">New Tuition Invoice ({month})</h3><button type="button" onClick={() => setCreateOpen(false)}><X className="w-4 h-4 text-slate-400" /></button></div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Student *</label>
              <SearchableStudentSelect
                items={students}
                value={createForm.studentId}
                onChange={(sid) => {
                  const st = students.find((s) => s._id === sid);
                  const { amount, label } = computeStudentCoursePrice(st, createForm.feeType, createForm.subjectId);
                  setCreateForm({
                    ...createForm,
                    studentId: sid,
                    amountUsd: amount,
                    itemLabel: label,
                    discountType: 'fixed',
                    discountValue: Number(st?.discountAmountUsd || 0),
                  });
                }}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Course / Subject</label>
              <select
                value={createForm.subjectId}
                onChange={(e) => {
                  const nextSubId = e.target.value;
                  const st = students.find((s) => s._id === createForm.studentId);
                  const { amount, label } = computeStudentCoursePrice(st, createForm.feeType, nextSubId);
                  setCreateForm({
                    ...createForm,
                    subjectId: nextSubId,
                    amountUsd: amount,
                    itemLabel: label || createForm.itemLabel,
                  });
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white font-semibold"
              >
                <option value="">All Student&apos;s Enrolled Courses (Auto)</option>
                {subjects.map((sb) => {
                  const st = students.find((s) => s._id === createForm.studentId);
                  const enrolled = (st?.subjectIds || []).some((x) => String(x?._id || x) === String(sb._id));
                  const fee = computeSubjectFee(sb, createForm.feeType);
                  return (
                    <option key={sb._id} value={sb._id}>
                      {sb.name?.en || sb.code}
                      {enrolled ? ' ✓ Enrolled' : ''}
                      {fee > 0 ? ` — ${formatUsd(fee)}` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fee Type (maps to PDF column)</label>
              <select
                value={createForm.feeType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  const st = students.find((s) => s._id === createForm.studentId);
                  const { amount, label } = computeStudentCoursePrice(st, nextType, createForm.subjectId);
                  setCreateForm({
                    ...createForm,
                    feeType: nextType,
                    ...(st || createForm.subjectId ? { amountUsd: amount, itemLabel: label || createForm.itemLabel } : {}),
                  });
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white font-semibold"
              >
                <option value="monthly">Monthly Fee (តម្លៃប្រចាំខែ)</option>
                <option value="course">Course Fee (តម្លៃជាវគ្គ)</option>
                <option value="semester">Semester Fee (តម្លៃប្រចាំឆមាស)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Description</label>
              <input value={createForm.itemLabel} onChange={(e) => setCreateForm({ ...createForm, itemLabel: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-3 items-start">
              <div>
                <div className="h-6 flex items-center mb-1">
                  <label className="text-[11px] font-semibold text-slate-600">Amount (USD) *</label>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={createForm.amountUsd}
                    onChange={(e) => setCreateForm({ ...createForm, amountUsd: e.target.value })}
                    className="w-full h-9 rounded-lg border border-slate-300 pl-6 pr-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
                  />
                </div>
              </div>
              <div>
                <div className="h-6 flex items-center justify-between gap-1 mb-1">
                  <label className="text-[11px] font-semibold text-slate-600">Discount</label>
                  <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setCreateForm({ ...createForm, discountType: 'fixed', discountValue: 0 })}
                      className={`px-2 py-0.5 rounded transition cursor-pointer ${
                        !isPercentDiscount ? 'bg-[#0a2558] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      USD
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreateForm({ ...createForm, discountType: 'percentage', discountValue: 0 })}
                      className={`px-2 py-0.5 rounded transition cursor-pointer ${
                        isPercentDiscount ? 'bg-[#0a2558] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      %
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">
                    {isPercentDiscount ? '%' : '$'}
                  </span>
                  <input
                    type="number"
                    step={isPercentDiscount ? '1' : '0.01'}
                    min="0"
                    max={isPercentDiscount ? '100' : rawCreateAmount || undefined}
                    value={createForm.discountValue}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === '') {
                        setCreateForm({ ...createForm, discountValue: '' });
                        return;
                      }
                      const num = Number(raw);
                      if (Number.isNaN(num)) return;
                      if (num < 0) {
                        setCreateForm({ ...createForm, discountValue: 0 });
                        return;
                      }
                      if (isPercentDiscount && num > 100) {
                        setCreateForm({ ...createForm, discountValue: 100 });
                        return;
                      }
                      setCreateForm({ ...createForm, discountValue: raw });
                    }}
                    placeholder={isPercentDiscount ? '0 - 100' : '0.00'}
                    className={`w-full h-9 rounded-lg border pl-6 pr-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 ${
                      discountInvalidMsg
                        ? 'border-rose-500 focus:ring-rose-200'
                        : 'border-slate-300 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]'
                    }`}
                  />
                </div>
                {discountInvalidMsg && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1">{discountInvalidMsg}</p>
                )}
              </div>
            </div>
            {rawCreateAmount > 0 && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-600">
                  Subtotal: <strong className="text-slate-800">{formatUsd(rawCreateAmount)}</strong>
                </span>
                <span className="text-emerald-700">
                  Discount:{' '}
                  <strong>
                    -{formatUsd(computedDiscountUsd)}
                    {isPercentDiscount && Number(createForm.discountValue) > 0 && !discountInvalidMsg
                      ? ` (${createForm.discountValue}%)`
                      : ''}
                  </strong>
                </span>
                <span className="text-[#0a2558] font-extrabold">
                  Total: {formatUsd(computedFinalTotal)}
                </span>
              </div>
            )}
            <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Due Date</label><input type="date" value={createForm.dueDate} onChange={(e) => setCreateForm({ ...createForm, dueDate: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" /></div>
            <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Note / កំណត់សម្គាល់ (Optional)</label><textarea rows={2} value={createForm.notes} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} placeholder="Add invoice note..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-[#0a2558] text-white text-xs font-bold disabled:opacity-60">Create Invoice</button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Generate Modal */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-xl">
            <h3 className="text-sm font-extrabold text-[#0a2558]">Bulk Generate Monthly Invoices</h3>
            <p className="text-xs text-slate-600">Creates invoices for all active students who don&apos;t have one for <strong>{month}</strong> yet.</p>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fallback Default Fee (USD)</label>
              <input type="number" min="0" step="0.01" value={bulkAmount} onChange={(e) => setBulkAmount(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBulkOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold">Cancel</button>
              <button type="button" onClick={handleBulkGenerate} disabled={saving} className="px-4 py-2 rounded-lg bg-[#0a2558] text-white text-xs font-bold disabled:opacity-60">Generate Now</button>
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleRecordPayment} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between"><h3 className="text-sm font-extrabold text-emerald-700">Record Payment — {payTarget.invoiceCode}</h3><button type="button" onClick={() => setPayTarget(null)}><X className="w-4 h-4 text-slate-400" /></button></div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <div><strong>Student:</strong> {payTarget.studentId?.fullNameEn}</div>
              <div><strong>Remaining Balance:</strong> <span className="text-rose-700 font-extrabold">{formatUsd(payTarget.balanceUsd)}</span></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Amount (USD) *</label><input type="number" step="0.01" min="0.01" max={payTarget.balanceUsd} value={payForm.amountUsd} onChange={(e) => setPayForm({ ...payForm, amountUsd: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" /></div>
              <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Date</label><input type="date" value={payForm.paidAt} onChange={(e) => setPayForm({ ...payForm, paidAt: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Method</label>
                <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
                  {PAYMENT_METHODS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Ref #</label><input value={payForm.referenceNo} onChange={(e) => setPayForm({ ...payForm, referenceNo: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" /></div>
            </div>
            <p className="text-[11px] text-emerald-700 font-medium">✓ Automatically posts as Completed Income in Income &amp; Expense.</p>
            {(payTarget.payments || []).length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700">Recorded Payments ({payTarget.payments.length})</div>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {payTarget.payments.map((p) => (
                    <div key={p._id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
                      <div>
                        <span className="font-bold text-emerald-700">{formatUsd(p.amountUsd)}</span>
                        <span className="text-slate-500 ml-1.5">• {p.paidAt} • {p.method}</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Void payment of ${formatUsd(p.amountUsd)} and reverse from Finance?`)) return;
                          try {
                            const res = await adminFetch(`/admin/school/invoices/${payTarget._id}/payments/${p._id}`, {
                              method: 'DELETE',
                            });
                            toast.success('Payment voided & Finance income reversed');
                            setPayTarget(res.data || null);
                            load();
                          } catch (err) {
                            toast.error(err.message);
                          }
                        }}
                        className="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold cursor-pointer"
                      >
                        Void
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayTarget(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-60">Confirm Payment</button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Official Invoice & Receipt Modal (A4 / A5 / Custom PDF) */}
      {receiptTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-5 space-y-4 shadow-2xl my-auto max-h-[94vh] overflow-y-auto">
            {/* Toolbar: Tabs + Size Selector + Download PDF + Print */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="inline-flex p-1 rounded-xl bg-slate-100 gap-1">
                <button
                  type="button"
                  onClick={() => setDocMode('invoice')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${docMode === 'invoice' ? 'bg-[#0a2558] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  INVOICE
                </button>
                <button
                  type="button"
                  onClick={() => setDocMode('receipt')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${docMode === 'receipt' ? 'bg-[#0a2558] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  RECEIPT
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={paperSize}
                  onChange={(e) => setPaperSize(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700"
                >
                  <option value="A4">A4 (210 × 297 mm)</option>
                  <option value="A5">A5 (148 × 210 mm)</option>
                  <option value="custom">Custom Size (mm)</option>
                </select>
                {paperSize === 'custom' && (
                  <div className="inline-flex items-center gap-1 text-xs">
                    <input
                      type="number"
                      min="80"
                      max="500"
                      value={customWMm}
                      onChange={(e) => setCustomWMm(e.target.value)}
                      className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs font-mono"
                      title="Width (mm)"
                    />
                    <span className="text-slate-400">×</span>
                    <input
                      type="number"
                      min="100"
                      max="700"
                      value={customHMm}
                      onChange={(e) => setCustomHMm(e.target.value)}
                      className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs font-mono"
                      title="Height (mm)"
                    />
                    <span className="text-[10px] text-slate-500 font-semibold">mm</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" /> {downloadingPdf ? 'Generating...' : 'Download PDF'}
                </button>
                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button type="button" onClick={() => setReceiptTarget(null)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>
            </div>

            {/* Live Document Preview (Note is edited directly inside the Note box) */}
            <div id="tuition-receipt-printable">
              <InvoiceDocument
                mode={docMode}
                invoice={{ ...receiptTarget, notes: noteDraft }}
                school={getSchoolMeta(receiptTarget)}
                editableNote
                noteValue={noteDraft}
                onNoteChange={setNoteDraft}
                onSaveNote={handleSaveNote}
                savingNote={savingNote}
                noteDirty={noteDraft !== (receiptTarget?.notes || '')}
              />
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Invoice"
        message={
          deleteTarget?.paidUsd > 0
            ? `Delete invoice ${deleteTarget?.invoiceCode}? This will also reverse ${formatUsd(deleteTarget.paidUsd)} of linked income from Finance and update the student's tuition status.`
            : `Delete invoice ${deleteTarget?.invoiceCode}?`
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            const res = await adminFetch(`/admin/school/invoices/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success(res.message || 'Invoice deleted');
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
