import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/storage';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-24 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 md:bottom-6"
      role="region"
      aria-label="Notifikasi"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isSuccess = toast.type === 'success';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-md transition-all duration-200 ${
              isError
                ? 'border-[#E22227]/50 bg-[#1B0D10]/95 text-[#F8FAFC]'
                : isSuccess
                ? 'border-[#22C55E]/35 bg-[#121815]/95 text-[#F8FAFC]'
                : 'border-[#55666E]/40 bg-[#141418]/95 text-[#F8FAFC]'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {isError ? (
                <AlertCircle className="h-4 w-4 text-[#E22227]" />
              ) : isSuccess ? (
                <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
              ) : (
                <Info className="h-4 w-4 text-[#94A3B8]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#F8FAFC]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-[#94A3B8]">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-white/10 hover:text-[#F8FAFC]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
