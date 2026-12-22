'use client';

import { useEffect, useMemo, useState } from 'react';
import { Banknote, Sparkles, CheckCircle2, Printer, Trash2, X, Download, RotateCcw } from 'lucide-react';
import { downloadCsv } from '@/lib/csvExport';
import { AdminShell } from '@/components/admin/AdminShell';
import { StatusBadge, ConfirmModal, LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch, getApiBase } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const formatUsd = (v) => {
  const n = Number(v) || 0;
  return `$${n.toLocaleString(undefined, { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
};

export default function PayrollPage() {
  const { toast } = useToast();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [branchFilter, setBranchFilter] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );
  const [slips, setSlips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [schoolSettings, setSchoolSettings] = useState(null);
  const [printSlip, setPrintSlip] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [voidTarget, setVoidTarget] = useState(null);
  const [autoDeductAbsent, setAutoDeductAbsent] = useState(false);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ month });
      if (branchFilter) qs.set('branchId', branchFilter);
      const res = await adminFetch(`/admin/school/payroll?${qs.toString()}`);
      setSlips(res.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load payroll');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch(`${getApiBase()}/public/settings`)
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (s?.data) setSchoolSettings(s.data); })
      .catch(() => {});
    const onBranch = (e) => setBranchFilter(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  useEffect(() => { load(); }, [month, branchFilter]);

  const totals = useMemo(() => {
    const totalPayroll = slips.reduce((s, r) => s + Number(r.netPayUsd || 0), 0);
    const totalPaid = slips.filter((r) => r.status === 'paid').reduce((s, r) => s + Number(r.netPayUsd || 0), 0);
    return { totalPayroll, totalPaid, pendingCount: slips.filter((r) => r.status !== 'paid').length };
  }, [slips]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await adminFetch('/admin/school/payroll/generate', {
        method: 'POST',
        body: JSON.stringify({ month, branchId: branchFilter || undefined, autoDeductAbsent }),
      });
      toast.success(res.message || 'Payroll generated');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdateField = async (slip, patch) => {
    try {
      await adminFetch(`/admin/school/payroll/${slip._id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMarkPaid = async (slip) => {
    try {
      await adminFetch(`/admin/school/payroll/${slip._id}/pay`, {
        method: 'POST',
        body: JSON.stringify({ paymentMethod: slip.paymentMethod || 'aba_bank', paidAt: new Date().toISOString().slice(0, 10) }),
      });
      toast.success('Marked paid & auto-posted to Income & Expense!');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePrintPayslip = () => {
    const src = document.getElementById('payslip-printable');
    if (!src) { window.print(); return; }
    document.getElementById('pay-direct-print-root')?.remove();
    document.getElementById('pay-print-style')?.remove();
    const portal = document.createElement('div');
    portal.id = 'pay-direct-print-root';
    portal.appendChild(src.cloneNode(true));
    document.body.appendChild(portal);
    const style = document.createElement('style');
    style.id = 'pay-print-style';
    style.textContent = `
      @page { size: A4 portrait; margin: 14mm; }
      @media print {
        html, body { background: #fff !important; height: auto !important; overflow: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body.printing-pay > *:not(#pay-direct-print-root) { display: none !important; }
        #pay-direct-print-root { display: block !important; width: 100% !important; }
        #pay-direct-print-root * { visibility: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      }
    `;
    document.head.appendChild(style);
    document.body.classList.add('printing-pay');
    const cleanup = () => {
      document.body.classList.remove('printing-pay');
      portal.remove();
      style.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  return (
    <AdminShell
      title="Teacher Payroll & Payslips"
      subtitle="Generate monthly salaries, adjust bonuses/deductions, mark paid (auto-posts salary expense to Finance), and print payslips"
      actions={
        <div className="flex items-center gap-2">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold" />
          <button
            type="button"
            onClick={() =>
              downloadCsv({
                filename: `payroll-${month}.csv`,
                columns: [
                  { label: 'Code', key: 'payrollCode' },
                  { label: 'Teacher', value: (r) => r.teacherId?.fullName?.en || r.teacherId?.fullName?.km || '—' },
                  { label: 'Staff Code', value: (r) => r.teacherId?.staffCode || '—' },
                  { label: 'Base Salary (USD)', key: 'baseSalaryUsd' },
                  { label: 'Bonus (USD)', key: 'bonusUsd' },
                  { label: 'Deduction (USD)', key: 'deductionUsd' },
                  { label: 'Net Pay (USD)', key: 'netPayUsd' },
                  { label: 'Status', key: 'status' },
                ],
                rows: slips,
              })
            }
            disabled={slips.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-700 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <label className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 cursor-pointer" title="Deduct Base/26 per absent day from Teacher Attendance">
            <input
              type="checkbox"
              checked={autoDeductAbsent}
              onChange={(e) => setAutoDeductAbsent(e.target.checked)}
              className="accent-[#0a2558]"
            />
            Auto-deduct absent
          </label>
          <button type="button" onClick={handleGenerate} disabled={generating} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer disabled:opacity-60">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" /> {generating ? 'Generating...' : 'Generate Payroll'}
          </button>
        </div>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#0a2558] flex items-center justify-center"><Banknote className="w-5 h-5" /></div>
          <div><div className="text-xl font-extrabold text-[#0a2558]">{formatUsd(totals.totalPayroll)}</div><div className="text-[11px] text-slate-500">Total Payroll ({slips.length})</div></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
          <div><div className="text-xl font-extrabold text-emerald-700">{formatUsd(totals.totalPaid)}</div><div className="text-[11px] text-slate-500">Total Paid</div></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xl font-extrabold text-amber-700">{totals.pendingCount}</div>
          <div className="text-[11px] text-slate-500">Draft / Unpaid Slips</div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : slips.length === 0 ? (
          <EmptyState title="No payroll slips for this month" message="Click Generate Payroll to create salary slips from active teachers." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[780px] text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                  <th className="py-3 px-3">Teacher / Staff</th>
                  <th className="py-3 px-3 text-right">Base</th>
                  <th className="py-3 px-3 text-right">Bonus</th>
                  <th className="py-3 px-3 text-right">Deduction</th>
                  <th className="py-3 px-3 text-right">Net Pay</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {slips.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{s.teacherId?.fullName?.en || s.payrollCode}</div>
                      <div className="text-[10px] font-mono text-slate-500">{s.payrollCode} • {s.teacherId?.position?.en || 'Staff'}</div>
                      {s.notes && <div className="text-[10px] text-slate-500 mt-0.5">{s.notes}</div>}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold">{formatUsd(s.baseSalaryUsd)}</td>
                    <td className="py-3 px-3 text-right">
                      {s.status === 'paid' ? formatUsd(s.bonusUsd) : (
                        <input type="number" min="0" step="1" defaultValue={s.bonusUsd} onBlur={(e) => handleUpdateField(s, { bonusUsd: Number(e.target.value) || 0 })} className="w-20 text-right rounded border border-slate-300 px-1.5 py-1 text-xs" />
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {s.status === 'paid' ? formatUsd(s.deductionUsd) : (
                        <input type="number" min="0" step="1" defaultValue={s.deductionUsd} onBlur={(e) => handleUpdateField(s, { deductionUsd: Number(e.target.value) || 0 })} className="w-20 text-right rounded border border-slate-300 px-1.5 py-1 text-xs" />
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-[#0a2558]">{formatUsd(s.netPayUsd)}</td>
                    <td className="py-3 px-3"><StatusBadge status={s.status} /></td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {s.status !== 'paid' && (
                          <button type="button" onClick={() => handleMarkPaid(s)} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer">
                            Mark Paid
                          </button>
                        )}
                        {s.status === 'paid' && (
                          <button
                            type="button"
                            onClick={() => setVoidTarget(s)}
                            title="Void paid slip & reverse Finance salary expense"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Void
                          </button>
                        )}
                        <button type="button" onClick={() => setPrintSlip(s)} className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 text-[#0a2558] cursor-pointer"><Printer className="w-3.5 h-3.5" /></button>
                        {s.status !== 'paid' && (
                          <button type="button" onClick={() => setDeleteTarget(s)} className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Printable Payslip Modal */}
      {printSlip && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0a2558]">Salary Payslip</h3>
              <div className="flex gap-2">
                <button type="button" onClick={handlePrintPayslip} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2558] text-white text-xs font-bold cursor-pointer"><Printer className="w-3.5 h-3.5" /> Print</button>
                <button type="button" onClick={() => setPrintSlip(null)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
            </div>
            <div id="payslip-printable" className="border-2 border-[#0a2558] rounded-xl p-6 space-y-4 bg-white">
              <div className="border-b-2 border-[#d4af37] pb-3 flex justify-between items-center">
                <div>
                  <div className="text-lg font-black text-[#0a2558]">{printSlip.branchId?.name?.en || schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap'}</div>
                  <div className="text-xs text-slate-500">Official Salary Payslip • {printSlip.month}</div>
                </div>
                <span className="font-mono text-xs font-bold text-slate-600">{printSlip.payrollCode}</span>
              </div>
              <div className="text-xs space-y-1">
                <div><strong>Employee:</strong> {printSlip.teacherId?.fullName?.en}</div>
                <div><strong>Position:</strong> {printSlip.teacherId?.position?.en || 'Teacher / Staff'}</div>
                <div><strong>Status:</strong> {printSlip.status?.toUpperCase()} {printSlip.paidAt ? `(${printSlip.paidAt})` : ''}</div>
              </div>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 text-xs">
                <div className="flex justify-between px-3 py-2"><span>Base Salary</span><strong>{formatUsd(printSlip.baseSalaryUsd)}</strong></div>
                <div className="flex justify-between px-3 py-2 text-emerald-700"><span>Bonus</span><strong>+{formatUsd(printSlip.bonusUsd)}</strong></div>
                <div className="flex justify-between px-3 py-2 text-rose-700"><span>Deduction</span><strong>-{formatUsd(printSlip.deductionUsd)}</strong></div>
                <div className="flex justify-between px-3 py-2.5 bg-slate-50 text-sm font-black text-[#0a2558]"><span>Net Pay</span><span>{formatUsd(printSlip.netPayUsd)}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(voidTarget)}
        title="Void Paid Payroll Slip"
        message={`Revert payroll slip ${voidTarget?.payrollCode} (${formatUsd(voidTarget?.netPayUsd)}) back to Draft and reverse its salary expense in Finance?`}
        onCancel={() => setVoidTarget(null)}
        onConfirm={async () => {
          try {
            const res = await adminFetch(`/admin/school/payroll/${voidTarget._id}/void`, { method: 'POST' });
            toast.success(res.message || 'Payroll payment voided');
            setVoidTarget(null);
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Payroll Slip"
        message={`Delete payroll slip ${deleteTarget?.payrollCode}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/school/payroll/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Payroll slip deleted');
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
