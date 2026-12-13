import { useEffect, useRef, useState, type FormEvent } from 'react';
import { extractApiErrorMessage } from '../services/api';
import { bookTickets } from '../services/bookingService';
import { getEventById } from '../services/eventService';
import { formatCurrency, formatDateTime } from '../services/formatters';
import type { Booking, EventItem } from '../types';
import { AlertBanner } from './AlertBanner';

interface BookTicketModalProps {
  event: EventItem;
  onClose: () => void;
  onSuccess: (booking: Booking) => void;
  onEventUpdated?: (updatedEvent: EventItem) => void;
}

const SEAT_REFRESH_INTERVAL_MS = 3000;

export function BookTicketModal({
  event,
  onClose,
  onSuccess,
  onEventUpdated,
}: BookTicketModalProps) {
  const [liveEvent, setLiveEvent] = useState<EventItem>(event);
  const [ticketInput, setTicketInput] = useState<string>('1');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const onEventUpdatedRef = useRef(onEventUpdated);

  const tickets = ticketInput ? Number.parseInt(ticketInput, 10) : 0;

  useEffect(() => {
    onEventUpdatedRef.current = onEventUpdated;
  }, [onEventUpdated]);

  useEffect(() => {
    let isMounted = true;

    async function refreshSeatAvailability() {
      try {
        const latest = await getEventById(event.id);
        if (!isMounted) return;
        setLiveEvent((prev) => {
          if (prev.seats_available !== latest.seats_available) {
            onEventUpdatedRef.current?.(latest);
          }
          return latest;
        });
      } catch {
        // Keep current state if a background poll fails transiently.
      }
    }

    const intervalId = window.setInterval(() => {
      void refreshSeatAvailability();
    }, SEAT_REFRESH_INTERVAL_MS);

    function handleVisibilityOrFocus() {
      if (document.visibilityState === 'visible') {
        void refreshSeatAvailability();
      }
    }

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [event.id]);

  const seatsFilledMessage =
    liveEvent.seats_available <= 0
      ? 'No seats available. This event is sold out.'
      : tickets > liveEvent.seats_available
        ? `Only ${liveEvent.seats_available} ticket(s) remaining. Please adjust your quantity.`
        : '';

  const seatChangedNotice =
    !seatsFilledMessage && liveEvent.seats_available < event.seats_available
      ? `Availability updated: ${liveEvent.seats_available} seat(s) remaining.`
      : '';

  const totalPrice = tickets * liveEvent.ticket_price;
  const isConfirmDisabled =
    isSubmitting ||
    liveEvent.seats_available <= 0 ||
    !Number.isInteger(tickets) ||
    tickets < 1 ||
    tickets > liveEvent.seats_available;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (!Number.isInteger(tickets) || tickets < 1) {
      setError('Please enter a whole number of at least 1 ticket.');
      return;
    }
    if (liveEvent.seats_available <= 0) {
      setError('No seats available. This event is sold out.');
      return;
    }
    if (tickets > liveEvent.seats_available) {
      setError(
        `Only ${liveEvent.seats_available} ticket(s) remaining. Please adjust your quantity.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await bookTickets(liveEvent.id, { tickets });
      onSuccess(booking);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to complete booking.'));
      try {
        const latest = await getEventById(liveEvent.id);
        setLiveEvent(latest);
        onEventUpdated?.(latest);
      } catch {
        // Ignore secondary refresh error.
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 id="book-modal-title" className="text-lg font-semibold text-slate-900">
                Book Tickets
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                Live seats
              </span>
            </div>
            <p className="text-sm text-slate-600">{liveEvent.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <div className="mt-4 space-y-1 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
          <p>
            <span className="font-semibold text-slate-800">Venue:</span> {liveEvent.venue}
          </p>
          <p>
            <span className="font-semibold text-slate-800">Starts:</span>{' '}
            {formatDateTime(liveEvent.date_time)}
          </p>
          <p>
            <span className="font-semibold text-slate-800">Available Seats:</span>{' '}
            <span
              className={`font-semibold ${
                liveEvent.seats_available <= 0 ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {liveEvent.seats_available}
            </span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {seatsFilledMessage && (
            <AlertBanner variant="error" message={seatsFilledMessage} />
          )}
          {!seatsFilledMessage && error && (
            <AlertBanner variant="error" message={error} />
          )}
          {seatChangedNotice && (
            <AlertBanner variant="info" message={seatChangedNotice} />
          )}

          <div>
            <label
              htmlFor="ticket-quantity"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Number of Tickets
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={liveEvent.seats_available <= 0 || tickets <= 1}
                onClick={() => {
                  setError('');
                  setTicketInput(String(Math.max(1, tickets - 1)));
                }}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-base font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                -
              </button>
              <input
                id="ticket-quantity"
                type="text"
                inputMode="numeric"
                pattern="[1-9][0-9]*"
                placeholder="1"
                value={ticketInput}
                disabled={liveEvent.seats_available <= 0}
                onChange={(e) => {
                  setError('');
                  const sanitized = e.target.value
                    .replace(/\D/g, '')
                    .replace(/^0+/, '');
                  setTicketInput(sanitized);
                }}
                onBlur={() => {
                  if (!ticketInput && liveEvent.seats_available > 0) {
                    setTicketInput('1');
                  }
                }}
                required
                className="h-10 flex-1 rounded-xl border border-slate-300 px-3 text-center text-sm font-semibold text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-100 disabled:bg-slate-100 disabled:text-slate-400"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                disabled={
                  liveEvent.seats_available <= 0 ||
                  tickets >= liveEvent.seats_available
                }
                onClick={() => {
                  setError('');
                  const next = Math.min(liveEvent.seats_available, tickets + 1);
                  setTicketInput(String(Math.max(1, next)));
                }}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-base font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
            <span className="font-medium text-slate-700">
              {ticketInput
                ? `Total (${tickets} x ${formatCurrency(liveEvent.ticket_price)})`
                : 'Total'}
            </span>
            <span className="text-base font-bold text-slate-900">
              {ticketInput ? formatCurrency(totalPrice) : '—'}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isConfirmDisabled}
              className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
            >
              {isSubmitting
                ? 'Booking...'
                : liveEvent.seats_available <= 0
                  ? 'Sold Out'
                  : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
