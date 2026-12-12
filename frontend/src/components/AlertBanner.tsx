interface AlertBannerProps {
  variant?: 'error' | 'success' | 'info';
  message: string;
  onDismiss?: () => void;
}

const VARIANT_STYLES: Record<NonNullable<AlertBannerProps['variant']>, string> = {
  error: 'border-rose-200 bg-rose-50 text-rose-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  info: 'border-indigo-200 bg-indigo-50 text-indigo-800',
};

export function AlertBanner({
  variant = 'error',
  message,
  onDismiss,
}: AlertBannerProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${VARIANT_STYLES[variant]}`}
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded px-1.5 py-0.5 text-xs font-semibold opacity-75 transition hover:opacity-100"
          aria-label="Dismiss message"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
