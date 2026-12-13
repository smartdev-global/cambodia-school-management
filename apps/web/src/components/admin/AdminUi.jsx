'use client';

import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, AlertCircle, RotateCw } from 'lucide-react';

export const StatusBadge = memo(function StatusBadge({ status }) {
  const styles = {
    published: 'bg-emerald-100 text-emerald-800',
    approved: 'bg-emerald-100 text-emerald-800',
    resolved: 'bg-emerald-100 text-emerald-800',
    active: 'bg-emerald-100 text-emerald-800',
    paid: 'bg-emerald-100 text-emerald-800',
    draft: 'bg-slate-100 text-slate-700',
    withdrawn: 'bg-slate-100 text-slate-600',
    pending_review: 'bg-amber-100 text-amber-800',
    partial: 'bg-amber-100 text-amber-800',
    scheduled: 'bg-sky-100 text-sky-800',
    in_progress: 'bg-sky-100 text-sky-800',
    graduated: 'bg-indigo-100 text-indigo-800',
    new: 'bg-rose-100 text-rose-800',
    rejected: 'bg-rose-100 text-rose-800',
    unpaid: 'bg-rose-100 text-rose-800',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
        styles[status] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {String(status || 'unknown').replace(/_/g, ' ')}
    </span>
  );
});

export function ConfirmModal({
  open,
  title,
  message,
  confirmText = 'Confirm',
  variant = 'danger', // 'danger' | 'primary' | 'success'
  onConfirm,
  onCancel,
}) {
  const btnCls =
    variant === 'success'
      ? 'bg-emerald-600 hover:bg-emerald-700'
      : variant === 'primary'
        ? 'bg-[#0a2558] hover:bg-[#154296]'
        : 'bg-rose-600 hover:bg-rose-700';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200"
          >
            <h3 className="text-base font-bold text-[#0a2558]">{title}</h3>
            <p className="text-sm text-slate-600 mt-2">{message}</p>
            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`px-4 py-2 rounded-xl text-white text-sm font-semibold transition cursor-pointer ${btnCls}`}
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function EmptyState({ title = 'No records found', message = 'Try adjusting your search or filters.', action = null }) {
  return (
    <div className="py-12 px-4 text-center">
      <div className="text-sm font-bold text-slate-800">{title}</div>
      <p className="text-xs text-slate-500 mt-1">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const LoadingSkeleton = memo(function LoadingSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-3 py-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
      ))}
    </div>
  );
});

export const ErrorBanner = memo(function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-800">
      <div className="flex items-center gap-2 font-medium">
        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-semibold hover:bg-rose-100 shrink-0 cursor-pointer"
        >
          <RotateCw className="w-3 h-3" /> Retry
        </button>
      )}
    </div>
  );
});

export const PaginationBar = memo(function PaginationBar({ meta, onPageChange }) {
  if (!meta || (meta.totalPages <= 1 && (meta.total || 0) <= (meta.limit || 20))) return null;
  const page = meta.page || 1;
  const totalPages = meta.totalPages || 1;

  return (
    <div className="pt-4 mt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
      <div>
        Page <span className="font-bold text-slate-900">{page}</span> of{' '}
        <span className="font-bold text-slate-900">{totalPages}</span> ({meta.total || 0} total)
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          Next <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
});
