'use client';

import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, SquarePen, Search, Save, Globe } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ConfirmModal, EmptyState, LoadingSkeleton, ErrorBanner } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const INITIAL = {
  routeKey: 'home',
  metaTitle: { km: '', en: '' },
  metaDescription: { km: '', en: '' },
  canonicalUrl: '',
};

export default function SeoManagementPage() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(INITIAL);
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const res = await adminFetch('/admin/website/seo?limit=50');
      setItems(res.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load SEO rules');
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => { load(); }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((s) =>
      [s.routeKey, s.metaTitle?.en, s.metaTitle?.km, s.metaDescription?.en]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [items, search]);

  const save = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.routeKey.trim()) {
      toast.error('Route key is required');
      return;
    }
    try {
      if (editingId) {
        await adminFetch(`/admin/website/seo/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        toast.success('SEO rule updated');
      } else {
        await adminFetch('/admin/website/seo', { method: 'POST', body: JSON.stringify(form) });
        toast.success('SEO rule saved');
      }
      setForm(INITIAL);
      setEditingId(null);
      setShowErrors(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AdminShell title="SEO Management" subtitle="Create, edit, and delete bilingual meta titles, descriptions & canonical URLs">
      <ErrorBanner message={errorMsg} onRetry={load} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <form noValidate onSubmit={save} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">{editingId ? 'Edit SEO Rule' : 'Add SEO Rule'}</h2>
            {editingId && (
              <button
                type="button"
                onClick={() => { setEditingId(null); setForm(INITIAL); setShowErrors(false); }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Route Key (e.g. home, news, teachers) <span className="text-rose-500">*</span>
            </label>
            <input
              required
              type="text"
              value={form.routeKey}
              onChange={(e) => setForm({ ...form, routeKey: e.target.value })}
              className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                showErrors && !form.routeKey.trim() ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]'
              }`}
            />
          </div>
          <BilingualInput label="Meta Title" value={form.metaTitle} onChange={(metaTitle) => setForm({ ...form, metaTitle })} />
          <BilingualInput label="Meta Description" multiline value={form.metaDescription} onChange={(metaDescription) => setForm({ ...form, metaDescription })} />
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Canonical URL (Optional)</label>
            <input
              type="text"
              placeholder="https://school.edu.kh/..."
              value={form.canonicalUrl || ''}
              onChange={(e) => setForm({ ...form, canonicalUrl: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {/* Google SERP Preview */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Google Search Preview</div>
            <div className="text-[11px] text-emerald-700 truncate flex items-center gap-1">
              <Globe className="w-3 h-3 shrink-0" />
              {form.canonicalUrl || `https://school-website/${form.routeKey === 'home' ? '' : form.routeKey}`}
            </div>
            <div className="text-sm font-bold text-[#1a0dab] truncate">
              {form.metaTitle?.en || 'Page Meta Title Preview'}
            </div>
            <div className="text-xs text-slate-600 line-clamp-2">
              {form.metaDescription?.en || 'Meta description will appear here in search engine results.'}
            </div>
          </div>

          <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition cursor-pointer shadow-sm">
            {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {editingId ? 'Save Changes' : 'Save SEO Rule'}
          </button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="text-sm font-bold text-slate-900">SEO Rules ({filteredItems.length})</div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search route or meta title..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
              />
            </div>
          </div>

          {loadingList ? (
            <LoadingSkeleton rows={4} />
          ) : filteredItems.length === 0 ? (
            <EmptyState title="No SEO rules found" subtitle="Add an SEO rule on the left to customize search metadata." />
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredItems.map((s) => (
                <div key={s._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-block font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 text-[#1d6ef5]">
                      /{s.routeKey === 'home' ? '' : s.routeKey}
                    </span>
                    <div className="text-sm font-semibold text-slate-900 mt-1 truncate">{s.metaTitle?.en || '—'}</div>
                    <div className="text-xs text-slate-500 line-clamp-1">{s.metaDescription?.en}</div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(s._id);
                        setShowErrors(false);
                        setForm({
                          routeKey: s.routeKey || '',
                          metaTitle: s.metaTitle || { km: '', en: '' },
                          metaDescription: s.metaDescription || { km: '', en: '' },
                          canonicalUrl: s.canonicalUrl || '',
                        });
                      }}
                      className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-500 hover:text-[#1d6ef5] transition cursor-pointer"
                    >
                      <SquarePen className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(s)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500 transition cursor-pointer">
                      <Trash2 className="w-4 h-4" />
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
        title="Delete SEO Rule"
        message={`Delete SEO rule for "${deleteTarget?.routeKey}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await adminFetch(`/admin/website/seo/${deleteTarget._id}`, { method: 'DELETE' });
          toast.success('SEO rule deleted');
          setDeleteTarget(null);
          load();
        }}
      />
    </AdminShell>
  );
}
