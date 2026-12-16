import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarX, Clock, X } from 'lucide-react';

export interface AvailabilityNoticeProps {
  open: boolean;
  title?: string;
  message?: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
  onClose: () => void;
}

/**
 * Centered, animated popup shown when a selected doctor/staff member is not
 * available for the chosen date or time. Used by both the patient self-booking
 * wizard and the reception appointment form.
 */
const AvailabilityNotice: React.FC<AvailabilityNoticeProps> = ({
  open,
  title = 'Doctor Unavailable',
  message,
  detail,
  actionLabel = 'Choose another time',
  onAction,
  onClose
}) => (
  <AnimatePresence>
    {open && (
      <motion.div
        className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        role="dialog"
        aria-modal="true"
      >
        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
        <motion.div
          className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
          initial={{ opacity: 0, scale: 0.9, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-rose-400 via-red-500 to-amber-400" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-5 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={18} />
          </button>

          <div className="px-8 pb-8 pt-7 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-rose-50 to-amber-50 ring-1 ring-rose-100">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-200">
                <CalendarX size={26} strokeWidth={2.2} />
              </span>
            </div>

            <h3 className="text-xl font-extrabold tracking-tight text-slate-800">{title}</h3>
            {message && <p className="mt-2 text-sm font-semibold text-rose-600">{message}</p>}
            {detail && <p className="mt-2 text-xs leading-relaxed text-slate-500">{detail}</p>}

            <div className="mt-6 flex items-center justify-center gap-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              <Clock size={13} /> Based on the clinic schedule
            </div>

            <button
              type="button"
              onClick={onAction || onClose}
              className="mt-6 w-full rounded-2xl bg-gradient-to-r from-rose-500 to-red-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-200 transition hover:brightness-110 active:scale-[0.99]"
            >
              {actionLabel}
            </button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

export default AvailabilityNotice;
