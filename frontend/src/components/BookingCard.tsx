import { formatCurrency, formatDateTime } from '../services/formatters';
import type { Booking } from '../types';

interface BookingCardProps {
  booking: Booking;
  onCancel: (bookingId: string) => void;
  isCancelling: boolean;
}

export function BookingCard({
  booking,
  onCancel,
  isCancelling,
}: BookingCardProps) {
  const isConfirmed = booking.status === 'confirmed';

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                isConfirmed
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {booking.status}
            </span>
            <span className="font-mono text-xs text-slate-500">
              {booking.event_code}
            </span>
          </div>

          <h3 className="text-lg font-semibold text-slate-900">
            {booking.event_name}
          </h3>
          <p className="text-sm text-slate-600">
            {booking.event_venue} • {formatDateTime(booking.event_date_time)}
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Total Paid
          </p>
          <p className="text-xl font-bold text-slate-900">
            {formatCurrency(booking.total_price)}
          </p>
          <p className="text-xs text-slate-500">
            {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''} @{' '}
            {formatCurrency(booking.unit_price)} each
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
        <div className="space-y-0.5">
          <p>Booked on: {formatDateTime(booking.booked_at)}</p>
          {booking.cancelled_at && (
            <p>Cancelled on: {formatDateTime(booking.cancelled_at)}</p>
          )}
        </div>

        {booking.can_cancel ? (
          <button
            type="button"
            onClick={() => onCancel(booking.id)}
            disabled={isCancelling}
            className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
          >
            {isCancelling ? 'Cancelling...' : 'Cancel Booking'}
          </button>
        ) : (
          <span className="text-xs font-medium text-slate-400">
            {isConfirmed ? 'Event already started' : 'Booking cancelled'}
          </span>
        )}
      </div>
    </article>
  );
}
