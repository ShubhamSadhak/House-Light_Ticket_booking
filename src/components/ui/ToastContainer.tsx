import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import React from 'react';
import { useToast, type ToastVariant } from '../../context/ToastContext.tsx';

const variantStyles: Record<ToastVariant, { border: string; iconColor: string; Icon: typeof Info }> = {
  success: {
    border: 'border-[var(--success)]/45',
    iconColor: 'text-[var(--success)]',
    Icon: CheckCircle2,
  },
  error: {
    border: 'border-[var(--danger)]/45',
    iconColor: 'text-[var(--danger)]',
    Icon: AlertCircle,
  },
  info: {
    border: 'border-[var(--primary)]/45',
    iconColor: 'text-[var(--primary)]',
    Icon: Info,
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed z-50 bottom-4 inset-x-4 md:bottom-auto md:top-5 md:right-5 md:left-auto md:w-96 flex flex-col gap-2.5 pointer-events-none"
    >
      {toasts.map((toast) => {
        const { border, iconColor, Icon } = variantStyles[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            style={{ boxShadow: 'var(--shadow-modal)' }}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${border} bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)]`}
          >
            <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 text-[var(--text-muted)] hover:text-[var(--text)] p-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
