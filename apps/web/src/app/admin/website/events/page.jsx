'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Trash2,
  SquarePen,
  Eye,
  ArrowLeft,
  ArrowRight,
  Check,
  Calendar,
  MapPin,
  Save,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { StatusBadge, ConfirmModal, EmptyState, LoadingSkeleton, ErrorBanner, PaginationBar } from '@/components/admin/AdminUi';
import dynamic from 'next/dynamic';
import {
  createBlock,
  htmlToInitialBlocks,
  blocksToBilingualHtml,
} from '@/components/admin/VisualBlockEditor';

const MobilePhoneFrame = dynamic(
  () => import('@/components/admin/MobilePreviewFrame').then((m) => m.MobilePhoneFrame),
  { ssr: false }
);
const MobilePreviewModal = dynamic(
  () => import('@/components/admin/MobilePreviewFrame').then((m) => m.MobilePreviewModal),
  { ssr: false }
);
const VisualBlockEditor = dynamic(
  () => import('@/components/admin/VisualBlockEditor').then((m) => m.VisualBlockEditor),
  { ssr: false, loading: () => <div className="h-48 rounded-xl bg-slate-100 animate-pulse" /> }
);
import { adminFetch } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDate } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

const INITIAL = {
  title: { km: '', en: '' },
  description: { km: '', en: '' },
  body: { km: '', en: '' },
  location: { km: '', en: '' },
  coverImage: '',
  startDate: '',
  status: 'published',
};

export default function EventsManagementPage() {
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [form, setForm] = useState(INITIAL);
  const [blocks, setBlocks] = useState([createBlock('content')]);
  const [editing, setEditing] = useState(null);
  const [step, setStep] = useState(1);
  const [step1Error, setStep1Error] = useState(false);
  const [savingStep, setSavingStep] = useState(false);
  const [previewEvent, setPreviewEvent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const res = await adminFetch(`/admin/website/events?limit=20&page=${page}&search=${encodeURIComponent(debouncedSearch)}`);
      setEvents(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load events');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    load();
  }, [page, debouncedSearch]);

  const openCreate = () => {
    setEditing('new');
    setStep(1);
    setStep1Error(false);
    setForm(INITIAL);
    setBlocks([createBlock('content')]);
  };

  const openEdit = (ev) => {
    setEditing(ev._id);
    setStep(1);
    setStep1Error(false);
    setForm({
      title: ev.title || { km: '', en: '' },
      description: ev.description || { km: '', en: '' },
      body: ev.body || { km: '', en: '' },
      location: ev.location || { km: '', en: '' },
      coverImage: ev.coverImage || '',
      startDate: ev.startDate ? new Date(ev.startDate).toISOString().slice(0, 16) : '',
      status: ev.status || 'published',
    });
    setBlocks(
      Array.isArray(ev.contentBlocks) && ev.contentBlocks.length > 0
        ? ev.contentBlocks
        : htmlToInitialBlocks(ev.body?.en || ev.description?.en, ev.body?.km || ev.description?.km)
    );
  };

  const persistEvent = async () => {
    const serializedBody = blocksToBilingualHtml(blocks);
    const payload = {
      ...form,
      body: serializedBody,
      contentBlocks: blocks,
    };
    let savedId = editing;
    if (editing === 'new') {
      const res = await adminFetch('/admin/website/events', { method: 'POST', body: JSON.stringify(payload) });
      savedId = res.data?._id;
      if (savedId) setEditing(savedId);
    } else {
      await adminFetch(`/admin/website/events/${editing}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    return savedId;
  };

  const saveStep1 = async (advanceToStep2 = false) => {
    if (savingStep) return;
    if (!form.title?.en?.trim() || !form.title?.km?.trim() || !form.startDate) {
      setStep1Error(true);
      toast.error('Please fill in all required fields');
      return;
    }
    setStep1Error(false);
    setSavingStep(true);
    const wasNew = editing === 'new';
    try {
      await persistEvent();
      load();
      if (advanceToStep2) {
        toast.success('Step 1 saved — continuing to Step 2');
        setStep(2);
      } else {
        toast.success(wasNew ? 'Step 1 saved' : 'Step 1 updated');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingStep(false);
    }
  };

  const goToStep2 = () => saveStep1(true);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    const wasNew = editing === 'new';
    try {
      await persistEvent();
      toast.success(wasNew ? 'Event created' : 'Event updated');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AdminShell
      title="News & Events"
      subtitle="Create, edit, and design school calendar events with visual block builder & mobile preview"
      actions={
        !editing && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#4f46e5] text-white text-xs font-bold shadow-sm hover:opacity-95 transition"
          >
            <Plus className="w-4 h-4" /> New Event
          </button>
        )
      }
    >
      {editing ? (
        <div className="space-y-5">
          {/* WIZARD HEADER BAR */}
          <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" />
              {editing === 'new' ? 'Create Event' : 'Edit Event'}
            </button>

            <div className="flex items-center gap-3 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl transition ${
                  step === 1 ? 'text-slate-900 font-bold' : 'text-emerald-700'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold ${
                    step === 1 ? 'bg-[#0f172a] text-white' : 'bg-emerald-500 text-white'
                  }`}
                >
                  {step > 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
                </span>
                <span>Basic event settings</span>
              </button>

              <span className="w-8 h-px bg-slate-200 hidden sm:inline-block" />

              <button
                type="button"
                onClick={goToStep2}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl transition ${
                  step === 2 ? 'text-slate-900 font-bold' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold ${
                    step === 2 ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  2
                </span>
                <span>Edit event details</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {step === 1 ? (
                <>
                  <button
                    type="button"
                    disabled={savingStep}
                    onClick={() => saveStep1(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition disabled:opacity-60"
                  >
                    {savingStep ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Save Step 1
                  </button>
                  <button
                    type="button"
                    disabled={savingStep}
                    onClick={goToStep2}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition disabled:opacity-60"
                  >
                    {savingStep ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                      </>
                    ) : (
                      <>
                        Next: Edit Content <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Back to Basic Info
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition"
                  >
                    Submit &amp; Save
                  </button>
                </>
              )}
            </div>
          </div>

          {step === 1 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  goToStep2();
                }}
                className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#0f172a] text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                    01
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">1. Basic Event Settings</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure event cover image, bilingual titles, schedule, location, and summary.
                    </p>
                    <span className="inline-block mt-2 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-bold">
                      Step 1 of 2
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                  <ImageUploadField
                    label="Event Cover Image"
                    folder="events"
                    value={form.coverImage}
                    onChange={(coverImage) => setForm({ ...form, coverImage })}
                  />
                </div>

                <BilingualInput
                  label="Event Title"
                  required
                  showError={step1Error}
                  value={form.title}
                  onChange={(title) => setForm({ ...form, title })}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Start Date &amp; Time <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      type="datetime-local"
                      value={form.startDate}
                      onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                      className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${
                        step1Error && !form.startDate
                          ? 'border-rose-500 focus:ring-rose-200'
                          : 'border-slate-300 focus:ring-blue-600'
                      }`}
                    />
                    {step1Error && !form.startDate && (
                      <p className="text-[11px] text-rose-600 mt-1">Start date &amp; time is required</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Status
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="scheduled">Scheduled</option>
                    </select>
                  </div>
                </div>

                <BilingualInput
                  label="Event Location"
                  value={form.location}
                  onChange={(location) => setForm({ ...form, location })}
                />

                <BilingualInput
                  label="Short Summary / Description"
                  multiline
                  value={form.description}
                  onChange={(description) => setForm({ ...form, description })}
                />

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition"
                  >
                    Continue to Visual Content Editor <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>

              <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Live Mobile Preview
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">iPhone 16 Pro</span>
                </div>
                <MobilePhoneFrame
                  compact
                  titleEn={form.title?.en}
                  titleKm={form.title?.km}
                  categoryLabel={form.location?.en || 'Campus Event'}
                  dateLabel={form.startDate ? form.startDate.slice(0, 10) : ''}
                  coverImage={form.coverImage}
                  blocks={blocks}
                  onEditStep2={goToStep2}
                />
              </div>
            </div>
          ) : (
            <VisualBlockEditor
              blocks={blocks}
              onChange={setBlocks}
              titleEn={form.title?.en}
              titleKm={form.title?.km}
              excerptEn={form.description?.en}
              categoryLabel={form.location?.en || 'Campus Event'}
              coverImage={form.coverImage}
            />
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <input
            type="text"
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
            placeholder="Search events by title..."
            className="w-full max-w-sm rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          <ErrorBanner message={errorMsg} onRetry={load} />
          {loadingList ? (
            <LoadingSkeleton rows={5} />
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5">Event Title</th>
                  <th className="py-2.5">Date &amp; Location</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.length === 0 ? (
                  <tr>
                    <td colSpan={4}>
                      <EmptyState title="No events found" message="Create your first school event." />
                    </td>
                  </tr>
                ) : (
                  events.map((ev, i) => (
                    <motion.tr
                      key={ev._id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: (i % 8) * 0.04 }}
                      className="virtual-row hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-3">
                        <div className="font-semibold text-slate-900">{ev.title?.en}</div>
                        <div className="text-xs text-slate-500 font-khmer">{ev.title?.km}</div>
                      </td>
                      <td className="py-3 text-xs text-slate-600 space-y-0.5">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-blue-600" />
                          {formatDate(ev.startDate)}
                        </div>
                        {ev.location?.en && (
                          <div className="flex items-center gap-1 text-slate-500">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {ev.location.en}
                          </div>
                        )}
                      </td>
                      <td className="py-3"><StatusBadge status={ev.status} /></td>
                      <td className="py-3 text-right space-x-1">
                        {ev.status === 'published' && (
                          <a
                            href={`/events/${ev.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex p-1.5 rounded-lg hover:bg-blue-50 text-[#1d6ef5]"
                            title="View Live Event"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button onClick={() => setPreviewEvent(ev)} className="p-1.5 rounded-lg hover:bg-slate-100" title="Mobile Preview">
                          <Eye className="w-4 h-4 text-slate-600" />
                        </button>
                        {hasPermission('website.content.edit') && (
                          <>
                            <button onClick={() => openEdit(ev)} className="p-1.5 rounded-lg hover:bg-slate-100" title="Edit">
                              <SquarePen className="w-4 h-4 text-slate-500" />
                            </button>
                            <button onClick={() => setDeleteTarget(ev)} className="p-1.5 rounded-lg hover:bg-rose-50" title="Delete">
                              <Trash2 className="w-4 h-4 text-rose-600" />
                            </button>
                          </>
                        )}
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          )}
          <PaginationBar meta={meta} onPageChange={setPage} />
        </div>
      )}

      <MobilePreviewModal
        open={Boolean(previewEvent)}
        title="Event Preview"
        onClose={() => setPreviewEvent(null)}
        titleEn={previewEvent?.title?.en}
        titleKm={previewEvent?.title?.km}
        excerptEn={previewEvent?.description?.en}
        categoryLabel={previewEvent?.location?.en || 'Campus Event'}
        dateLabel={previewEvent?.startDate ? new Date(previewEvent.startDate).toISOString().slice(0, 10) : ''}
        coverImage={previewEvent?.coverImage}
        bodyHtml={previewEvent?.body?.en || previewEvent?.description?.en}
        blocks={previewEvent?.contentBlocks?.length ? previewEvent.contentBlocks : null}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Event"
        message={`Delete "${deleteTarget?.title?.en}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/website/events/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Event deleted');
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
