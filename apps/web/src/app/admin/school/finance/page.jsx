'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Clock,
  Plus,
  SquarePen,
  Trash2,
  Download,
  BarChart3,
  List,
  Printer,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ReferenceLine,
} from 'recharts';

function formatUsd(value) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString(undefined, {
    minimumFractionDigits: Number.isInteger(abs) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-$${formatted}` : `$${formatted}`;
}

function formatAxisUsd(val) {
  const n = Number(val) || 0;
  if (Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return `$${n}`;
}

function CashflowTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const inc = payload.find((p) => p.dataKey === 'income')?.value ?? 0;
  const exp = payload.find((p) => p.dataKey === 'expense')?.value ?? 0;
  const net = payload.find((p) => p.dataKey === 'net')?.value ?? (inc - exp);
  return (
    <div className="bg-white/95 backdrop-blur-sm rounded-xl border border-slate-200 shadow-lg px-3.5 py-2.5 text-xs space-y-1">
      <div className="font-mono font-bold text-[#0a2558] pb-1 border-b border-slate-100">{label}</div>
      <div className="flex items-center justify-between gap-4 text-emerald-700 font-semibold">
        <span>Income</span><span>{formatUsd(inc)}</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-rose-700 font-semibold">
        <span>Expense</span><span>{formatUsd(exp)}</span>
      </div>
      <div className={`flex items-center justify-between gap-4 font-extrabold pt-1 border-t border-slate-100 ${net >= 0 ? 'text-[#0a2558]' : 'text-rose-700'}`}>
        <span>Net</span><span>{formatUsd(net)}</span>
      </div>
    </div>
  );
}
import { AdminShell } from '@/components/admin/AdminShell';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal, LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const INCOME_CATS = [
  ['tuition', 'Tuition Fee'],
  ['registration', 'Registration'],
  ['materials_kits', 'Materials / Robotics Kits'],
  ['events', 'Events / Camps'],
  ['donation', 'Donation / Sponsor'],
  ['other_income', 'Other Income'],
];

const EXPENSE_CATS = [
  ['salary', 'Staff Salary'],
  ['rent', 'Campus Rent'],
  ['utilities', 'Electricity & Internet'],
  ['equipment', 'Robotics / Lab Equipment'],
  ['marketing', 'Marketing & Ads'],
  ['maintenance', 'Maintenance'],
  ['other_expense', 'Other Expense'],
];

const PAYMENT_LABELS = {
  cash: 'Cash',
  aba_bank: 'ABA Bank',
  bakong_khqr: 'Bakong KHQR',
  wing: 'Wing',
  acleda: 'ACLEDA',
  card: 'Card',
  other: 'Other',
};

const INITIAL = {
  type: 'income',
  category: 'tuition',
  title: '',
  description: '',
  amountUsd: 0,
  paymentMethod: 'aba_bank',
  transactionDate: new Date().toISOString().slice(0, 10),
  branchId: '',
  referenceNo: '',
  receiptUrl: '',
  status: 'completed',
};

export default function FinancePage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('ledger'); // 'ledger' | 'report'
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [branchFilter, setBranchFilter] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('admin_branch_id') || '';
    return '';
  });
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [branches, setBranches] = useState([]);
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [totalTxCount, setTotalTxCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    adminFetch('/admin/school/branches?limit=100')
      .then((brRes) => setBranches(brRes.data || []))
      .catch(() => {});
  }, []);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const sumQs = new URLSearchParams({ month });
      const listQs = new URLSearchParams({ limit: '200', month });
      if (branchFilter) {
        sumQs.set('branchId', branchFilter);
        listQs.set('branchId', branchFilter);
      }
      if (typeFilter) listQs.set('type', typeFilter);
      if (statusFilter) listQs.set('status', statusFilter);
      if (debouncedSearch) listQs.set('search', debouncedSearch);

      const [sumRes, listRes] = await Promise.all([
        adminFetch(`/admin/school/finance/summary?${sumQs.toString()}`),
        adminFetch(`/admin/school/finance?${listQs.toString()}`),
      ]);
      setSummary(sumRes.data || null);
      setTransactions(listRes.data || []);
      setTotalTxCount(listRes.pagination?.total ?? (listRes.data || []).length);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load finance data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const onBranch = (e) => setBranchFilter(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  useEffect(() => {
    load();
  }, [month, branchFilter, typeFilter, statusFilter, debouncedSearch]);

  const activeCategories = form.type === 'income' ? INCOME_CATS : EXPENSE_CATS;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.title.trim() || Number(form.amountUsd) <= 0) {
      toast.error('Please enter a title and an amount greater than $0');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, branchId: form.branchId || null };
      if (editingId) {
        await adminFetch(`/admin/school/finance/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success('Transaction updated');
      } else {
        await adminFetch('/admin/school/finance', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Transaction recorded');
      }
      setForm({ ...INITIAL, type: form.type, category: form.type === 'income' ? 'tuition' : 'salary' });
      setEditingId(null);
      setShowErrors(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const headers = ['Code', 'Date', 'Type', 'Category', 'Title', 'Amount USD', 'Payment', 'Branch', 'Ref #', 'Status'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = transactions.map((t) => [
      t.transactionCode, t.transactionDate, t.type, t.category, t.title, t.amountUsd,
      PAYMENT_LABELS[t.paymentMethod] || t.paymentMethod, t.branchId?.name?.en || '', t.referenceNo || '', t.status,
    ].map(esc).join(','));
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finance-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reportStats = useMemo(() => {
    const incomeCats = (summary?.categories || []).filter((c) => c.type === 'income');
    const expenseCats = (summary?.categories || []).filter((c) => c.type === 'expense');
    const totalIncome = summary?.totalIncome || 0;
    const totalExpense = summary?.totalExpense || 0;
    const netBalance = summary?.netBalance || 0;
    const marginPct = summary?.marginPct ?? (totalIncome > 0 ? Math.round((netBalance / totalIncome) * 1000) / 10 : 0);
    const paymentMethods = summary?.paymentMethods || [];

    return { incomeCats, expenseCats, totalIncome, totalExpense, netBalance, marginPct, paymentMethods };
  }, [summary]);

  const exportReportCsv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      ['Finance Report', month].map(esc).join(','),
      ['Total Income (USD)', reportStats.totalIncome].map(esc).join(','),
      ['Total Expense (USD)', reportStats.totalExpense].map(esc).join(','),
      ['Net Balance (USD)', reportStats.netBalance].map(esc).join(','),
      ['Profit Margin (%)', `${reportStats.marginPct}%`].map(esc).join(','),
      '',
      ['Type', 'Category', 'Amount (USD)'].map(esc).join(','),
      ...(summary?.categories || []).map((c) => [c.type, c.category, c.total].map(esc).join(',')),
    ];
    const csv = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finance-report-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintReport = () => {
    const src = document.getElementById('finance-report-printable');
    if (!src) {
      window.print();
      return;
    }
    document.getElementById('fin-direct-print-root')?.remove();
    document.getElementById('fin-print-style')?.remove();
    const portal = document.createElement('div');
    portal.id = 'fin-direct-print-root';
    portal.appendChild(src.cloneNode(true));
    document.body.appendChild(portal);
    const style = document.createElement('style');
    style.id = 'fin-print-style';
    style.textContent = `
      @page { size: A4 portrait; margin: 12mm; }
      @media print {
        html, body {
          background: #ffffff !important;
          height: auto !important;
          overflow: visible !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body.printing-fin > *:not(#fin-direct-print-root) { display: none !important; }
        #fin-direct-print-root { display: block !important; width: 100% !important; }
        #fin-direct-print-root * {
          visibility: visible !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #fin-direct-print-root > div > div {
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }
      }
    `;
    document.head.appendChild(style);
    document.body.classList.add('printing-fin');
    const cleanup = () => {
      document.body.classList.remove('printing-fin');
      portal.remove();
      style.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  return (
    <AdminShell
      title="Income & Expense"
      subtitle="Track tuition income, salaries, operating expenses, payment methods & monthly cashflow"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('ledger')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md cursor-pointer ${activeTab === 'ledger' ? 'bg-[#0a2558] text-white' : 'text-slate-600'}`}
            >
              <List className="w-3.5 h-3.5" /> Ledger
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md cursor-pointer ${activeTab === 'report' ? 'bg-[#0a2558] text-white' : 'text-slate-600'}`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> Report
            </button>
          </div>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
          />
          {activeTab === 'report' ? (
            <>
              <button type="button" onClick={handlePrintReport} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold">
                <Printer className="w-3.5 h-3.5" /> Print Report
              </button>
              <button type="button" onClick={exportReportCsv} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700">
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={exportCsv}
              disabled={transactions.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          )}
        </div>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      {/* KPI Row (Realized Completed Cashflow + Separate Pending Summary) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-extrabold text-emerald-700">{formatUsd(summary?.totalIncome ?? 0)}</div>
            <div className="text-[11px] text-slate-500">
              Completed Income ({summary?.incomeCount ?? 0})
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
            <TrendingDown className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-extrabold text-rose-700">{formatUsd(summary?.totalExpense ?? 0)}</div>
            <div className="text-[11px] text-slate-500">
              Completed Expense ({summary?.expenseCount ?? 0})
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#0a2558] flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className={`text-xl font-extrabold ${(summary?.netBalance ?? 0) >= 0 ? 'text-[#0a2558]' : 'text-rose-700'}`}>
              {formatUsd(summary?.netBalance ?? 0)}
            </div>
            <div className="text-[11px] text-slate-500">
              Net Balance • {summary?.marginPct ?? 0}% margin
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-extrabold text-amber-700">{summary?.pendingCount ?? 0}</div>
            <div className="text-[11px] text-slate-500 truncate" title={`Pending Income: ${formatUsd(summary?.pendingIncome ?? 0)} | Pending Expense: ${formatUsd(summary?.pendingExpense ?? 0)}`}>
              Pending ({formatUsd((summary?.pendingIncome ?? 0) + (summary?.pendingExpense ?? 0))})
            </div>
          </div>
        </div>
      </div>

      {/* Contiguous 6-Month Cashflow Chart */}
      {(summary?.trend || []).length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-slate-900">
              Income vs Expense &amp; Net Balance Trend
            </h3>
            <span className="text-[11px] font-medium text-slate-500">
              Completed cashflow • 6 months ending {summary?.month || month}
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={summary.trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} tickFormatter={formatAxisUsd} width={54} />
                <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="2 2" />
                <Tooltip content={<CashflowTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="income" name="Income (USD)" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={38} />
                <Bar dataKey="expense" name="Expense (USD)" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={38} />
                <Line
                  type="monotone"
                  dataKey="net"
                  name="Net Balance (USD)"
                  stroke="#0a2558"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#0a2558' }}
                  activeDot={{ r: 5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'report' ? (
        <div id="finance-report-printable" className="space-y-5">
          {/* Summary Banner */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-extrabold text-[#0a2558]">Financial Statement — {month}</h2>
                <p className="text-xs text-slate-500">
                  {branchFilter ? (branches.find((b) => b._id === branchFilter)?.name?.en || 'Selected Branch') : 'All School Branches'}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${reportStats.netBalance >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                Profit Margin: {reportStats.marginPct}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5">
                <div className="text-[11px] font-bold text-emerald-700 uppercase">Total Income</div>
                <div className="text-2xl font-black text-emerald-800 mt-0.5">${reportStats.totalIncome.toLocaleString()}</div>
              </div>
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5">
                <div className="text-[11px] font-bold text-rose-700 uppercase">Total Expense</div>
                <div className="text-2xl font-black text-rose-800 mt-0.5">${reportStats.totalExpense.toLocaleString()}</div>
              </div>
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3.5">
                <div className="text-[11px] font-bold text-[#0a2558] uppercase">Net Balance</div>
                <div className={`text-2xl font-black mt-0.5 ${reportStats.netBalance >= 0 ? 'text-[#0a2558]' : 'text-rose-700'}`}>
                  ${reportStats.netBalance.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h3 className="text-sm font-bold text-emerald-700">Income by Category</h3>
              {reportStats.incomeCats.length === 0 ? (
                <p className="text-xs text-slate-400">No income recorded for {month}.</p>
              ) : (
                reportStats.incomeCats.map((c) => {
                  const pct = reportStats.totalIncome > 0 ? Math.round((c.total / reportStats.totalIncome) * 100) : 0;
                  return (
                    <div key={c.category} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="capitalize text-slate-700">{c.category.replace(/_/g, ' ')}</span>
                        <span className="text-emerald-700">${c.total.toLocaleString()} ({pct}%)</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h3 className="text-sm font-bold text-rose-700">Expense by Category</h3>
              {reportStats.expenseCats.length === 0 ? (
                <p className="text-xs text-slate-400">No expenses recorded for {month}.</p>
              ) : (
                reportStats.expenseCats.map((c) => {
                  const pct = reportStats.totalExpense > 0 ? Math.round((c.total / reportStats.totalExpense) * 100) : 0;
                  return (
                    <div key={c.category} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="capitalize text-slate-700">{c.category.replace(/_/g, ' ')}</span>
                        <span className="text-rose-700">${c.total.toLocaleString()} ({pct}%)</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-rose-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Payment Method & Monthly Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Payment Methods ({month})</h3>
              {reportStats.paymentMethods.length === 0 ? (
                <p className="text-xs text-slate-400">No transactions yet.</p>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500">
                      <th className="py-2">Method</th>
                      <th className="py-2 text-right">Income</th>
                      <th className="py-2 text-right">Expense</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportStats.paymentMethods.map((pm) => (
                      <tr key={pm.method}>
                        <td className="py-2 font-semibold text-slate-800">{PAYMENT_LABELS[pm.method] || pm.method}</td>
                        <td className="py-2 text-right font-bold text-emerald-700">${pm.income.toLocaleString()}</td>
                        <td className="py-2 text-right font-bold text-rose-700">${pm.expense.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Monthly Comparison</h3>
              {(summary?.trend || []).length === 0 ? (
                <p className="text-xs text-slate-400">No trend data yet.</p>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500">
                      <th className="py-2">Month</th>
                      <th className="py-2 text-right">Income</th>
                      <th className="py-2 text-right">Expense</th>
                      <th className="py-2 text-right">Net</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.trend.map((row) => {
                      const net = Math.round(((row.income || 0) - (row.expense || 0)) * 100) / 100;
                      return (
                        <tr key={row.month}>
                          <td className="py-2 font-mono font-bold text-slate-800">{row.month}</td>
                          <td className="py-2 text-right font-semibold text-emerald-700">${(row.income || 0).toLocaleString()}</td>
                          <td className="py-2 text-right font-semibold text-rose-700">${(row.expense || 0).toLocaleString()}</td>
                          <td className={`py-2 text-right font-extrabold ${net >= 0 ? 'text-[#0a2558]' : 'text-rose-700'}`}>${net.toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Transaction' : 'Record Transaction'}</h2>
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setForm({ ...form, type: 'income', category: 'tuition' })}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${form.type === 'income' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600'}`}
            >
              + Income
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, type: 'expense', category: 'salary' })}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${form.type === 'expense' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600'}`}
            >
              - Expense
            </button>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
              {activeCategories.map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Title <span className="text-rose-500">*</span></label>
            <input
              placeholder="e.g. Tuition Fee — Grade 1"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2 text-xs ${showErrors && !form.title.trim() ? 'border-rose-500' : 'border-slate-300'}`}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Amount (USD) <span className="text-rose-500">*</span></label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.amountUsd}
                onChange={(e) => setForm({ ...form, amountUsd: Number(e.target.value) || 0 })}
                className={`w-full rounded-lg border px-3 py-2 text-xs ${showErrors && Number(form.amountUsd) <= 0 ? 'border-rose-500' : 'border-slate-300'}`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Date</label>
              <input type="date" value={form.transactionDate} onChange={(e) => setForm({ ...form, transactionDate: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Payment Method</label>
              <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
                {Object.entries(PAYMENT_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
              <option value="">Branch (optional)</option>
              {branches.map((b) => (
                <option key={b._id} value={b._id}>{b.name?.en || b.code}</option>
              ))}
            </select>
            <input placeholder="Ref / Invoice #" value={form.referenceNo} onChange={(e) => setForm({ ...form, referenceNo: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
          </div>
          <ImageUploadField label="Receipt Image / PDF (Optional)" folder="finance" value={form.receiptUrl} onChange={(receiptUrl) => setForm({ ...form, receiptUrl })} />
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Save Entry'}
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
            <div className="flex flex-wrap gap-2 flex-1">
              <input
                placeholder="Search Student ID, title, code, ref..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                <option value="">All Types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                <option value="">All Status</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
              </select>
              {(search || typeFilter || statusFilter) && (
                <button
                  type="button"
                  onClick={() => { setSearch(''); setTypeFilter(''); setStatusFilter(''); }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Showing {transactions.length} of {totalTxCount}
            </span>
          </div>

          {loading ? (
            <LoadingSkeleton rows={5} />
          ) : transactions.length === 0 ? (
            <EmptyState title="No transactions for this month" message="Record your first income or expense entry on the left." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[660px] text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                    <th className="py-3 px-3">Transaction</th>
                    <th className="py-3 px-3">Category / Payment</th>
                    <th className="py-3 px-3 text-right">Amount</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((tx) => (
                    <tr key={tx._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900">{tx.title}</span>
                          {String(tx.description || '').startsWith('Auto-posted from invoice ') && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9.5px] font-bold">
                              Auto: Invoice
                            </span>
                          )}
                          {String(tx.description || '').startsWith('Auto-posted from payroll ') && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-700 text-[9.5px] font-bold">
                              Auto: Payroll
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {tx.transactionCode} • {tx.transactionDate}
                          {tx.branchId?.name?.en ? ` • ${tx.branchId.name.en}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs">
                        <div className="capitalize font-semibold text-slate-700">{tx.category.replace(/_/g, ' ')}</div>
                        <div className="text-[10px] text-slate-500">{PAYMENT_LABELS[tx.paymentMethod] || tx.paymentMethod}</div>
                      </td>
                      <td className={`py-3 px-3 text-right text-xs font-extrabold whitespace-nowrap ${tx.type === 'income' ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {tx.type === 'income' ? '+' : '-'}${Number(tx.amountUsd).toLocaleString()}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={tx.status} />
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(tx._id);
                              setForm({
                                type: tx.type,
                                category: tx.category,
                                title: tx.title,
                                description: tx.description || '',
                                amountUsd: tx.amountUsd,
                                paymentMethod: tx.paymentMethod || 'cash',
                                transactionDate: tx.transactionDate,
                                branchId: tx.branchId?._id || tx.branchId || '',
                                referenceNo: tx.referenceNo || '',
                                receiptUrl: tx.receiptUrl || '',
                                status: tx.status || 'completed',
                              });
                            }}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                          >
                            <SquarePen className="w-3.5 h-3.5" />
                          </button>
                          {(() => {
                            const isAuto =
                              String(tx.description || '').startsWith('Auto-posted from invoice ') ||
                              String(tx.description || '').startsWith('Auto-posted from payroll ');
                            return (
                              <button
                                type="button"
                                disabled={isAuto}
                                title={
                                  isAuto
                                    ? 'Auto-posted entry: void from Tuition Invoices or Payroll to keep ledgers in sync'
                                    : 'Delete transaction'
                                }
                                onClick={() => !isAuto && setDeleteTarget(tx)}
                                className={`w-8 h-8 inline-flex items-center justify-center rounded-lg border ${
                                  isAuto
                                    ? 'border-slate-200 text-slate-300 cursor-not-allowed'
                                    : 'border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer'
                                }`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            );
                          })()}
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
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Transaction"
        message={`Delete "${deleteTarget?.title}" ($${deleteTarget?.amountUsd})?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/school/finance/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Transaction deleted');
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
