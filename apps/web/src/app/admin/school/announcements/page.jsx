'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Megaphone,
  Send,
  Users,
  RefreshCw,
  Loader2,
  Clock,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ConfirmModal, LoadingSkeleton, ErrorBanner } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const QUICK_TEMPLATES = [
  {
    label: 'Fee Reminder',
    title: 'Tuition Fee Reminder / រំលឹកបង់ថ្លៃសិក្សា',
    message: 'Dear Parents, please settle your outstanding tuition invoice before the due date. Thank you!',
  },
  {
    label: 'School Holiday',
    title: 'Holiday Notice / ថ្ងៃឈប់សម្រាក',
    message: 'Please be informed that school will be closed for the upcoming public holiday.',
  },
  {
    label: 'Exam Schedule',
    title: 'Exam Notice / កាលវិភាគប្រឡង',
    message: 'Upcoming exams start next week. Please ensure students arrive 15 minutes early.',
  },
  {
    label: 'Parent Meeting',
    title: 'Parent Meeting / ប្រជុំមាតាបិតា',
    message: 'You are invited to attend our parent-teacher meeting this Saturday at 09:00 AM.',
  },
];

export default function AnnouncementsPage() {
  const { toast } = useToast();
  const [branchId, setBranchId] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );
  const [audience, setAudience] = useState('all_students');
  const [classroomId, setClassroomId] = useState('');
  const [classrooms, setClassrooms] = useState([]);
  const [recipientCount, setRecipientCount] = useState(0);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const h = (e) => setBranchId(e.detail || '');
    window.addEventListener('admin-branch-change', h);
    return () => window.removeEventListener('admin-branch-change', h);
  }, []);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    setErrorMsg('');
    try {
      const q = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
      const qCls = branchId ? `?branchId=${encodeURIComponent(branchId)}&limit=100` : '?limit=100';
      const [hRes, cRes] = await Promise.all([
        adminFetch(`/admin/school/broadcasts/history${q}`),
        adminFetch(`/admin/school/classrooms${qCls}`),
      ]);
      setHistory(hRes.data || []);
      setClassrooms(cRes.data || []);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to load announcements');
    } finally {
      setLoadingHistory(false);
    }
  }, [branchId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    const qs = new URLSearchParams({ audience });
    if (branchId) qs.set('branchId', branchId);
    if (audience === 'classroom' && classroomId) qs.set('classroomId', classroomId);
    adminFetch(`/admin/school/broadcasts/preview?${qs.toString()}`)
      .then((res) => setRecipientCount(res.data?.count ?? 0))
      .catch(() => setRecipientCount(0));
  }, [audience, branchId, classroomId]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error('Please enter a message');
      return;
    }
    if (recipientCount === 0) {
      toast.error('No recipients match this audience');
      return;
    }
    setConfirmOpen(true);
  };

  const executeSend = async () => {
    setConfirmOpen(false);
    setSending(true);
    try {
      const res = await adminFetch('/admin/school/broadcasts/send', {
        method: 'POST',
        body: JSON.stringify({
          audience,
          branchId: branchId || undefined,
          classroomId: audience === 'classroom' ? classroomId : undefined,
          title,
          message,
        }),
      });
      toast.success(res.message || 'Announcement sent');
      setTitle('');
      setMessage('');
      loadHistory();
    } catch (err) {
      toast.error(err?.message || 'Failed to send announcement');
    } finally {
      setSending(false);
    }
  };

  return (
    <AdminShell
      title="Announcements & Broadcast"
      subtitle="Send bilingual notices to parents, overdue-tuition students, classrooms, or teachers (auto-sends to Telegram when configured)"
    >
      {errorMsg && <ErrorBanner message={errorMsg} onRetry={loadHistory} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Composer */}
        <form onSubmit={handleSend} className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-blue-600" />
              Compose Broadcast
            </h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-bold">
              <Users className="w-3.5 h-3.5" />
              {recipientCount} recipient(s)
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => {
                  setTitle(tpl.title);
                  setMessage(tpl.message);
                }}
                className="px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700"
              >
                + {tpl.label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Audience</label>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold"
            >
              <option value="all_students">All Active Students (Parents)</option>
              <option value="overdue_tuition">Overdue / Unpaid Tuition Students</option>
              <option value="classroom">Specific Classroom</option>
              <option value="teachers">All Active Teachers & Staff</option>
            </select>
          </div>

          {audience === 'classroom' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Classroom</label>
              <select
                value={classroomId}
                onChange={(e) => setClassroomId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">-- Select Classroom --</option>
                {classrooms.map((c) => (
                  <option key={c._id} value={c._id}>{c.name || c.code}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title (Optional)</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Holiday Notice / ថ្ងៃឈប់សម្រាក"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message (EN / KM) *</label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your announcement message..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={sending || recipientCount === 0}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send Announcement ({recipientCount})
          </button>
        </form>

        {/* History */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Recent Broadcast History</h2>
            <button
              type="button"
              onClick={loadHistory}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          {loadingHistory ? (
            <div className="p-5"><LoadingSkeleton rows={4} /></div>
          ) : history.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No announcements sent yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
              {history.map((h, i) => (
                <div key={i} className="p-4 space-y-1.5">
                  <p className="text-xs font-medium text-slate-800 whitespace-pre-wrap">{h.message}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(h.sentAt).toLocaleString('en-GB')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-slate-700">
                      {h.count} recipient(s)
                    </span>
                    <span className="uppercase font-bold text-blue-600">{h.channel}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        h.status === 'sent'
                          ? 'bg-emerald-100 text-emerald-700'
                          : h.status === 'failed'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {h.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Send Announcement"
        message={`Send this broadcast announcement to ${recipientCount} recipient(s)?`}
        confirmText="Send Now"
        variant="primary"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={executeSend}
      />
    </AdminShell>
  );
}
