import { useState, type FormEvent } from 'react';
import { extractApiErrorMessage } from '../services/api';
import { bookTickets } from '../services/bookingService';
import { formatCurrency, formatDateTime } from '../services/formatters';
import type { Booking, EventItem } from '../types';
import { AlertBanner } from './AlertBanner';

interface BookTicketModalProps {
  event: EventItem;
  onClose: () => void;
  onSuccess: (booking: Booking) => void;
}

export function BookTicketModal({
  event,
  onClose,
  onSuccess,
}: BookTicketModalProps) {
  const [tickets, setTickets] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const totalPrice = tickets * event.ticket_price;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (!Number.isInteger(tickets) || tickets < 1) {
      setError('Please enter a whole number of at least 1 ticket.');
      return;
    }
    if (tickets > event.seats_available) {
      setError(`Only ${event.seats_available} seats are available.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await bookTickets(event.id, { tickets });
      onSuccess(booking);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to complete booking.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="book-modal-title" className="text-lg font-semibold text-slate-900">
              Book Tickets
            </h2>
            <p className="text-sm text-slate-600">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1">
          <p>
            <span className="font-semibold text-slate-800">Venue:</span> {event.venue}
          </p>
          <p>
            <span className="font-semibold text-slate-800">Starts:</span>{' '}
            {formatDateTime(event.date_time)}
          </p>
          <p>
            <span className="font-semibold text-slate-800">Available Seats:</span>{' '}
            {event.seats_available}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && <AlertBanner variant="error" message={error} />}

          <div>
            <label
              htmlFor="ticket-quantity"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Number of Tickets
            </label>
            <input
              id="ticket-quantity"
              type="number"
              min={1}
              max={Math.max(1, event.seats_available)}
              step={1}
              value={tickets}
              onChange={(e) => setTickets(Number(e.target.value))}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm">
            <span className="font-medium text-slate-700">
              Total ({tickets} x {formatCurrency(event.ticket_price)})
            </span>
            <span className="text-base font-bold text-indigo-700">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || event.seats_available <= 0}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
