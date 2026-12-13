'use client';

import { useEffect, useState } from 'react';
import {
  Tag,
  Plus,
  SquarePen,
  Trash2,
  Calculator,
  Percent,
  DollarSign,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmModal,
  LoadingSkeleton,
  ErrorBanner,
  EmptyState,
} from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const INITIAL = {
  code: '',
  name: { en: '', km: '' },
  description: { en: '', km: '' },
  discountType: 'percentage',
  discountValue: 10,
  maxDiscountUsd: 0,
  startDate: '',
  endDate: '',
  usageLimit: 0,
  applicableGradeIds: [],
  applicableBranchIds: [],
  isActive: true,
};

function fmtDate(val) {
  return val ? String(val).slice(0, 10) : '';
}

function getValidityBadge(p) {
  if (!p.isActive) return { label: 'Hidden', cls: 'bg-slate-100 text-slate-500' };
  const now = new Date();
  if (p.startDate && new Date(p.startDate) > now) return { label: 'Scheduled', cls: 'bg-blue-100 text-blue-700' };
  if (p.endDate && new Date(p.endDate) < now) return { label: 'Expired', cls: 'bg-rose-100 text-rose-700' };
  if (p.usageLimit > 0 && p.usedCount >= p.usageLimit) return { label: 'Limit Reached', cls: 'bg-amber-100 text-amber-800' };
  return { label: 'Active', cls: 'bg-emerald-100 text-emerald-700' };
}

export default function PromotionsPage() {
  const { toast } = useToast();
  const [promotions, setPromotions] = useState([]);
  const [grades, setGrades] = useState([]);
  const [branches, setBranches] = useState([]);
  const [branchFilter, setBranchFilter] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [calcCode, setCalcCode] = useState('');
  const [calcBase, setCalcBase] = useState(1000);
  const [calcResult, setCalcResult] = useState(null);

  useEffect(() => {
    const onBranch = (e) => setBranchFilter(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [pRes, oRes, bRes] = await Promise.all([
        adminFetch('/admin/school/promotions?limit=100'),
        adminFetch('/admin/school/academics/options'),
        adminFetch('/admin/school/branches?limit=100'),
      ]);
      const allPromos = pRes.data || [];
      setPromotions(
        branchFilter
          ? allPromos.filter((p) => !p.applicableBranchIds?.length || p.applicableBranchIds.some((id) => String(id?._id || id) === branchFilter))
          : allPromos
      );
      setGrades(oRes.data?.grades || []);
      setBranches(bRes.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load promotions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [branchFilter]);

  const inputCls = (invalid, extra = '') =>
    `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${extra} ${
      invalid ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
    }`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.code.trim() || !form.name.en.trim() || !form.name.km.trim() || form.discountValue <= 0) {
      toast.error('Please fill in required promotion fields and discount value > 0');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
      };
      if (editingId) {
        await adminFetch(`/admin/school/promotions/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success('Promotion updated');
      } else {
        await adminFetch('/admin/school/promotions', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Promotion created');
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

  const toggleActive = async (p) => {
    try {
      await adminFetch(`/admin/school/promotions/${p._id}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !p.isActive }),
      });
      toast.success(p.isActive ? 'Promotion hidden' : 'Promotion activated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleArr = (key, id) => {
    setForm((prev) => {
      const list = prev[key] || [];
      return { ...prev, [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
    });
  };

  const runCalc = async () => {
    setCalcResult(null);
    if (!calcCode.trim()) {
      toast.error('Enter a promotion code to test');
      return;
    }
    try {
      const res = await adminFetch('/admin/school/promotions/calculate', {
        method: 'POST',
        body: JSON.stringify({ code: calcCode.trim(), baseTuitionUsd: Number(calcBase) || 0 }),
      });
      setCalcResult(res.data);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AdminShell
      title="Promotions & Discounts"
      subtitle="Manage tuition promo codes, percentage/fixed discounts, validity dates, and eligibility"
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Promotion' : 'New Promotion / Discount'}</h2>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Promo Code <span className="text-rose-500">*</span></label>
            <input placeholder="e.g. EARLY2027" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className={inputCls(showErrors && !form.code.trim(), 'font-mono uppercase')} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (EN) <span className="text-rose-500">*</span></label>
            <input placeholder="Early Bird 2027" value={form.name.en} onChange={(e) => setForm({ ...form, name: { ...form.name, en: e.target.value } })} className={inputCls(showErrors && !form.name.en.trim())} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (KM) <span className="text-rose-500">*</span></label>
            <input placeholder="បញ្ចុះតម្លៃចុះឈ្មោះមុន" value={form.name.km} onChange={(e) => setForm({ ...form, name: { ...form.name, km: e.target.value } })} className={inputCls(showErrors && !form.name.km.trim(), 'font-khmer')} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Discount Type</label>
              <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed_usd">Fixed Amount ($)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Value <span className="text-rose-500">*</span></label>
              <input type="number" min="0" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) || 0 })} className={inputCls(showErrors && form.discountValue <= 0)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Max Cap ($) (0=none)</label>
              <input type="number" min="0" value={form.maxDiscountUsd} onChange={(e) => setForm({ ...form, maxDiscountUsd: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Usage Limit (0=∞)</label>
              <input type="number" min="0" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Start Date</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">End Date</label>
              <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
          </div>
          {grades.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Applicable Grades (empty = all)</label>
              <div className="flex flex-wrap gap-1.5 p-2 rounded-lg border border-slate-200 bg-slate-50">
                {grades.map((g) => {
                  const active = form.applicableGradeIds.includes(g._id);
                  return (
                    <button key={g._id} type="button" onClick={() => toggleArr('applicableGradeIds', g._id)} className={`px-2 py-0.5 rounded text-[10px] font-bold border ${active ? 'bg-[#0a2558] text-white border-[#0a2558]' : 'bg-white text-slate-600 border-slate-300'}`}>
                      {g.code}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {branches.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Applicable Branches (empty = all)</label>
              <div className="flex flex-wrap gap-1.5 p-2 rounded-lg border border-slate-200 bg-slate-50">
                {branches.map((b) => {
                  const active = form.applicableBranchIds.includes(b._id);
                  return (
                    <button key={b._id} type="button" onClick={() => toggleArr('applicableBranchIds', b._id)} className={`px-2 py-0.5 rounded text-[10px] font-bold border ${active ? 'bg-[#0a2558] text-white border-[#0a2558]' : 'bg-white text-slate-600 border-slate-300'}`}>
                      {b.code}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Add Promotion'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); setShowErrors(false); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 space-y-5">
          {/* Quick Calculator */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-bold text-[#0a2558] mb-2.5 flex items-center gap-1.5">
              <Calculator className="w-4 h-4" /> Quick Discount Calculator
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input placeholder="Promo code (e.g. EARLY2027)" value={calcCode} onChange={(e) => setCalcCode(e.target.value.toUpperCase())} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono uppercase w-48" />
              <input type="number" min="0" placeholder="Tuition USD" value={calcBase} onChange={(e) => setCalcBase(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs w-32" />
              <button type="button" onClick={runCalc} className="px-3.5 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold">
                Calculate
              </button>
              {calcResult && (
                <div className="ml-auto text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-lg">
                  Discount: <span className="font-bold">-${calcResult.discountAmountUsd}</span> → Final: <span className="font-extrabold">${calcResult.finalTuitionFeeUsd}</span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-bold mb-3">All Promotions ({promotions.length})</h3>
            {loading ? (
              <LoadingSkeleton rows={4} />
            ) : promotions.length === 0 ? (
              <EmptyState title="No promotions yet" message="Create your first tuition discount code on the left." />
            ) : (
              <div className="space-y-3">
                {promotions.map((p) => {
                  const badge = getValidityBadge(p);
                  return (
                    <div key={p._id} className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-extrabold">
                            {p.discountType === 'percentage' ? <Percent className="w-3 h-3" /> : <DollarSign className="w-3 h-3" />}
                            {p.discountType === 'percentage' ? `${p.discountValue}% OFF` : `$${p.discountValue} OFF`}
                          </span>
                          <span className="font-mono text-xs font-bold text-[#0a2558] bg-blue-50 px-2 py-0.5 rounded">{p.code}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badge.cls}`}>{badge.label}</span>
                        </div>
                        <div className="text-xs font-bold text-slate-900">{p.name?.en} <span className="font-normal text-slate-500 font-khmer">• {p.name?.km}</span></div>
                        <div className="text-[11px] text-slate-500">
                          Valid: {fmtDate(p.startDate) || 'Any'} → {fmtDate(p.endDate) || 'Any'} • Used: {p.usedCount || 0} / {p.usageLimit > 0 ? p.usageLimit : '∞'}
                          {p.maxDiscountUsd > 0 ? ` • Max cap: $${p.maxDiscountUsd}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleActive(p)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${p.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                        >
                          {p.isActive ? 'Active' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(p._id);
                            setForm({
                              code: p.code || '',
                              name: p.name || { en: '', km: '' },
                              description: p.description || { en: '', km: '' },
                              discountType: p.discountType || 'percentage',
                              discountValue: p.discountValue ?? 0,
                              maxDiscountUsd: p.maxDiscountUsd ?? 0,
                              startDate: fmtDate(p.startDate),
                              endDate: fmtDate(p.endDate),
                              usageLimit: p.usageLimit ?? 0,
                              applicableGradeIds: (p.applicableGradeIds || []).filter(Boolean).map((g) => g._id || g),
                              applicableBranchIds: (p.applicableBranchIds || []).filter(Boolean).map((b) => b._id || b),
                              isActive: p.isActive !== false,
                            });
                          }}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                        >
                          <SquarePen className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(p)} className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Promotion"
        message={`Delete promotion "${deleteTarget?.code}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/school/promotions/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Promotion deleted');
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
