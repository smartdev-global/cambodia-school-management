'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Star,
  Power,
  Trash2,
  SquarePen,
  SlidersHorizontal,
  Check,
  X,
  Layers,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ConfirmModal, EmptyState, LoadingSkeleton, ErrorBanner } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { useAdminTheme } from '@/context/AdminThemeContext';

const INITIAL_FORM = {
  name: '',
  slug: '',
  description: '',
  primaryColor: '#2563EB',
  accentColor: '#3B82F6',
  mode: 'light',
  cornerRadius: '8px',
  fontFamily: 'Plus Jakarta Sans',
  contrastPreset: 'aa',
  borderOpacity: 100,
  isDefault: false,
  isActive: true,
};

function hexToRgb(hex = '#2563EB') {
  const clean = String(hex).replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return [37, 99, 235];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastRatio(hexBg, hexFg = '#FFFFFF') {
  const l1 = relativeLuminance(hexBg);
  const l2 = relativeLuminance(hexFg);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2));
}

function getWcagLabel(ratio) {
  if (ratio >= 7) return { label: 'AAA', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (ratio >= 4.5) return { label: 'AA', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (ratio >= 3) return { label: 'AA Large', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
  return { label: 'Low', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
}

function autoAdjustHexForWhite(hex, minRatio = 4.6) {
  let [r, g, b] = hexToRgb(hex);
  const toHex = (rv, gv, bv) =>
    `#${[rv, gv, bv].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  let current = toHex(r, g, b);
  let steps = 0;
  while (getContrastRatio(current, '#FFFFFF') < minRatio && steps < 40) {
    r *= 0.9;
    g *= 0.9;
    b *= 0.9;
    current = toHex(r, g, b);
    steps += 1;
  }
  return current;
}

function slugify(str = '') {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AdminThemesPage() {
  const { toast } = useToast();
  const { applyAdminThemeLocal } = useAdminTheme();

  const [themes, setThemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [modeFilter, setModeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await adminFetch('/admin/themes');
      setThemes(res.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load admin themes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return themes.filter((t) => {
      if (modeFilter !== 'all' && t.mode !== modeFilter) return false;
      if (statusFilter === 'active' && !t.isActive) return false;
      if (statusFilter === 'disabled' && t.isActive) return false;
      if (!q) return true;
      return [t.name, t.slug, t.description].filter(Boolean).some((v) => v.toLowerCase().includes(q));
    });
  }, [themes, modeFilter, statusFilter, search]);

  const appliedTheme = themes.find((t) => t.isApplied) || themes.find((t) => t.isDefault) || themes[0];

  const openCreate = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditingId(t._id);
    setForm({
      name: t.name || '',
      slug: t.slug || '',
      description: t.description || '',
      primaryColor: t.primaryColor || '#2563EB',
      accentColor: t.accentColor || '#3B82F6',
      mode: t.mode || 'light',
      cornerRadius: t.cornerRadius || '8px',
      fontFamily: t.fontFamily || 'Plus Jakarta Sans',
      contrastPreset: t.contrastPreset || 'aa',
      borderOpacity: t.borderOpacity ?? 100,
      isDefault: Boolean(t.isDefault),
      isActive: t.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Theme Name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: form.slug.trim() || slugify(form.name),
        borderOpacity: Number(form.borderOpacity || 100),
      };
      if (editingId) {
        const res = await adminFetch(`/admin/themes/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast.success('Admin theme updated');
        if (res?.data?.isApplied) applyAdminThemeLocal(res.data);
      } else {
        await adminFetch('/admin/themes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast.success('Admin theme created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const applyTheme = async (t) => {
    try {
      const res = await adminFetch(`/admin/themes/${t._id}/apply`, { method: 'PATCH' });
      applyAdminThemeLocal(res.data);
      toast.success(`"${t.name}" applied to Admin Dashboard`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const setDefault = async (t) => {
    try {
      await adminFetch(`/admin/themes/${t._id}/default`, { method: 'PATCH' });
      toast.success(`"${t.name}" set as default`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleStatus = async (t) => {
    try {
      await adminFetch(`/admin/themes/${t._id}/toggle`, { method: 'PATCH' });
      toast.success(`Theme ${t.isActive ? 'disabled' : 'enabled'}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const primaryRatio = getContrastRatio(form.primaryColor);
  const accentRatio = getContrastRatio(form.accentColor);
  const primaryBadge = getWcagLabel(primaryRatio);
  const accentBadge = getWcagLabel(accentRatio);

  return (
    <AdminShell
      title="Admin Themes & Contrast Studio"
      subtitle="Manage dynamic Admin Dashboard themes, inspect WCAG 2.1 AA/AAA contrast compliance, and apply colors exclusively to Admin"
      actions={
        <button
          type="button"
          onClick={openCreate}
          style={{ backgroundColor: 'var(--admin-primary, #2563EB)', borderRadius: 'var(--admin-radius, 10px)' }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create Theme
        </button>
      }
    >
      <div className="space-y-5">
        {/* Filter & Summary Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
              <Layers className="w-3.5 h-3.5" /> {themes.length} Themes
            </span>
            {appliedTheme && (
              <span
                style={{ backgroundColor: 'var(--admin-primary, #2563EB)' }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-white text-xs font-bold shadow-xs"
              >
                <Star className="w-3.5 h-3.5 fill-current" /> Applied: {appliedTheme.name}
              </span>
            )}

            <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200">
              {[
                { key: 'all', label: 'All Modes' },
                { key: 'light', label: 'Light' },
                { key: 'dark', label: 'Dark' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setModeFilter(m.key)}
                  style={modeFilter === m.key ? { backgroundColor: 'var(--admin-primary, #2563EB)' } : undefined}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    modeFilter === m.key ? 'text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200">
              {[
                { key: 'all', label: 'All Status' },
                { key: 'active', label: 'Active' },
                { key: 'disabled', label: 'Disabled' },
              ].map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setStatusFilter(s.key)}
                  style={statusFilter === s.key ? { backgroundColor: 'var(--admin-primary, #2563EB)' } : undefined}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    statusFilter === s.key ? 'text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or slug..."
              className="w-full rounded-xl border border-slate-200 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
            />
          </div>
        </div>

        <ErrorBanner message={errorMsg} onRetry={load} />

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No themes found" subtitle="Create a custom Admin theme or clear your filters." />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filtered.map((t) => {
              const ratio = getContrastRatio(t.primaryColor);
              const wcag = getWcagLabel(ratio);
              return (
                <div
                  key={t._id}
                  style={{ borderRadius: 'var(--admin-radius, 12px)' }}
                  className={`bg-white border p-5 shadow-sm transition hover:shadow-md space-y-4 ${
                    t.isApplied ? 'border-2 border-[#2563EB]' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center -space-x-1.5">
                          <span className="w-4 h-4 rounded-full border border-white shadow-xs" style={{ backgroundColor: t.primaryColor }} />
                          <span className="w-4 h-4 rounded-full border border-white shadow-xs" style={{ backgroundColor: t.accentColor }} />
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">{t.primaryColor}</span>
                        <h3 className="text-sm font-extrabold text-slate-900">{t.name}</h3>
                        {t.isDefault && (
                          <span
                            style={{ backgroundColor: 'var(--admin-primary, #2563EB)' }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-white text-[10px] font-bold"
                          >
                            <Star className="w-2.5 h-2.5 fill-current" /> Default
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            t.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {t.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      {t.description && <p className="text-xs text-slate-500">{t.description}</p>}
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 shrink-0">{t.slug}</span>
                  </div>

                  {/* Live Action Preview Box */}
                  <div
                    style={{ borderRadius: t.cornerRadius || '8px' }}
                    className={`p-3.5 border flex items-center justify-between gap-3 ${
                      t.mode === 'dark' ? 'bg-slate-900 border-slate-700' : 'bg-slate-50/80 border-slate-200/80'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        style={{ backgroundColor: t.primaryColor, borderRadius: t.cornerRadius || '8px' }}
                        className="px-3.5 py-1.5 text-white text-xs font-bold shadow-xs"
                      >
                        Primary Action
                      </span>
                      <span
                        style={{ backgroundColor: t.accentColor, borderRadius: t.cornerRadius || '8px' }}
                        className="px-3 py-1.5 text-white text-xs font-bold shadow-xs"
                      >
                        Accent Badge
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-mono">
                      <span className={t.mode === 'dark' ? 'text-slate-300' : 'text-slate-500'}>{ratio}:1</span>
                      <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${wcag.cls}`}>
                        {wcag.label}
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400">
                    {t.mode === 'dark' ? 'Dark Mode' : 'Light Mode'} • {t.cornerRadius} Radius • {t.fontFamily} •{' '}
                    {t.contrastPreset === 'aaa' ? 'High Contrast (AAA)' : 'Standard Contrast (AA)'} • {t.borderOpacity}% Border
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={t.isApplied || !t.isActive}
                      onClick={() => applyTheme(t)}
                      style={
                        t.isApplied
                          ? { backgroundColor: t.primaryColor }
                          : undefined
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        t.isApplied
                          ? 'text-white shadow-xs cursor-default'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-50'
                      }`}
                    >
                      {t.isApplied ? <Check className="w-3.5 h-3.5" /> : null}
                      {t.isApplied ? 'Applied to Admin' : 'Apply to Admin'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      {!t.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDefault(t)}
                          title="Set as Default"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleStatus(t)}
                        title={t.isActive ? 'Disable Theme' : 'Enable Theme'}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      {!t.isApplied && !t.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(t)}
                          title="Delete Theme"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(t)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        <SquarePen className="w-3.5 h-3.5" /> Edit
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Theme Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-3 sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {editingId ? 'Edit Admin Theme' : 'Create Theme'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure color tokens, mode, corner radius, and typography for the Admin Dashboard.
                </p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Theme Name *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        name: e.target.value,
                        ...(!editingId ? { slug: slugify(e.target.value) } : {}),
                      }))
                    }
                    placeholder="Midnight Cyber"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Theme Slug *</label>
                  <input
                    required
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                    placeholder="midnight-cyber"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Clean high-contrast palette for school administrators."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Primary Color Hex *</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.primaryColor}
                      onChange={(e) => setForm({ ...form, primaryColor: e.target.value.toUpperCase() })}
                      className="w-9 h-9 rounded-lg border border-slate-200 p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={form.primaryColor}
                      onChange={(e) => setForm({ ...form, primaryColor: e.target.value.toUpperCase() })}
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1.5">
                    <span>Ratio: <strong>{primaryRatio}:1</strong> ({primaryBadge.label})</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Accent Color Hex</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.accentColor}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value.toUpperCase() })}
                      className="w-9 h-9 rounded-lg border border-slate-200 p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={form.accentColor}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value.toUpperCase() })}
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 flex items-center justify-between gap-1">
                    <span>Ratio: <strong>{accentRatio}:1</strong> ({accentBadge.label})</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          primaryColor: autoAdjustHexForWhite(prev.primaryColor, prev.contrastPreset === 'aaa' ? 7 : 4.6),
                          accentColor: autoAdjustHexForWhite(prev.accentColor, prev.contrastPreset === 'aaa' ? 7 : 4.6),
                        }))
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3 h-3" /> Auto-Adjust
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Appearance Mode</label>
                  <select
                    value={form.mode}
                    onChange={(e) => setForm({ ...form, mode: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs bg-white font-semibold"
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Corner Radius</label>
                  <select
                    value={form.cornerRadius}
                    onChange={(e) => setForm({ ...form, cornerRadius: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs bg-white font-semibold"
                  >
                    <option value="4px">Compact (4px)</option>
                    <option value="8px">Medium (8px)</option>
                    <option value="12px">Rounded (12px)</option>
                    <option value="16px">Pill (16px)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Font Family</label>
                  <select
                    value={form.fontFamily}
                    onChange={(e) => setForm({ ...form, fontFamily: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs bg-white font-semibold"
                  >
                    <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                    <option value="Inter">Inter</option>
                    <option value="System UI">System UI</option>
                    <option value="Noto Sans Khmer">Noto Sans Khmer</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Contrast Preset</label>
                  <select
                    value={form.contrastPreset}
                    onChange={(e) => setForm({ ...form, contrastPreset: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs bg-white font-semibold"
                  >
                    <option value="aa">Standard WCAG AA</option>
                    <option value="aaa">High Contrast AAA</option>
                  </select>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
                    <span>Border Opacity</span>
                    <span className="font-mono">{form.borderOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={form.borderOpacity}
                    onChange={(e) => setForm({ ...form, borderOpacity: Number(e.target.value) })}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isDefault}
                    onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  Set as System Default Theme
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  Theme is active and available for Admin
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ backgroundColor: 'var(--admin-primary, #2563EB)' }}
                  className="px-5 py-2 rounded-xl text-white text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Theme'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Admin Theme"
        message={`Delete "${deleteTarget?.name}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/themes/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Theme deleted');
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
