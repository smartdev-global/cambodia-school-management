'use client';

import { motion, AnimatePresence } from 'framer-motion';

export function StatusBadge({ status }) {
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
}

export function ConfirmModal({ open, title, message, onConfirm, onCancel }) {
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
                onClick={onCancel}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition"
              >
                Confirm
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
