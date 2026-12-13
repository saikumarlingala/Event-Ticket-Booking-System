import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertBanner } from '../components/AlertBanner';
import { BookTicketModal } from '../components/BookTicketModal';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useCurrentTimeMs } from '../hooks/useCurrentTimeMs';
import { extractApiErrorMessage } from '../services/api';
import { getEventById } from '../services/eventService';
import { formatCurrency, formatDateTime } from '../services/formatters';
import type { Booking, EventItem } from '../types';

export function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const nowMs = useCurrentTimeMs();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [isBookOpen, setIsBookOpen] = useState<boolean>(false);
  const [refreshTick, setRefreshTick] = useState<number>(0);

  useEffect(() => {
    if (!eventId) return;
    let isMounted = true;

    async function fetchDetails(id: string) {
      try {
        const data = await getEventById(id);
        if (!isMounted) return;
        setEvent(data);
        setError('');
      } catch (err) {
        if (!isMounted) return;
        setError(extractApiErrorMessage(err, 'Unable to load event details.'));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void fetchDetails(eventId);

    const intervalId = window.setInterval(() => {
      void fetchDetails(eventId);
    }, 5000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [eventId, refreshTick]);

  function handleBookingSuccess(booking: Booking) {
    setIsBookOpen(false);
    setSuccessMessage(
      `Booking confirmed for ${booking.tickets} ticket(s). Total: ${formatCurrency(booking.total_price)}.`,
    );
    setRefreshTick((prev) => prev + 1);
  }

  if (isLoading) {
    return <LoadingSpinner label="Loading event details..." />;
  }

  if (error || !event) {
    return (
      <div className="space-y-4">
        <AlertBanner variant="error" message={error || 'Event not found.'} />
        <Link
          to="/"
          className="inline-flex rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to Events
        </Link>
      </div>
    );
  }

  const hasStarted = new Date(event.date_time).getTime() <= nowMs;
  const isSoldOut = event.seats_available <= 0;
  const isBookDisabled = hasStarted || isSoldOut;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/"
        className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-700"
      >
        &larr; Back to Upcoming Events
      </Link>

      {successMessage && (
        <AlertBanner
          variant="success"
          message={successMessage}
          onDismiss={() => setSuccessMessage('')}
        />
      )}

      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-500">
            Code: {event.event_code}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-bold text-slate-900">{event.name}</h1>

        <dl className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Venue
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">{event.venue}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Date & Time
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {formatDateTime(event.date_time)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Ticket Price
            </dt>
            <dd className="mt-1 text-lg font-bold text-slate-900">
              {formatCurrency(event.ticket_price)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Seats Available
            </dt>
            <dd
              className={`mt-1 text-lg font-bold ${
                isSoldOut ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {event.seats_available}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
          <p className="text-xs text-slate-500">
            Ticket prices are locked at the time of booking.
          </p>
          <button
            type="button"
            disabled={isBookDisabled}
            onClick={() => setIsBookOpen(true)}
            className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
          >
            {hasStarted
              ? 'Event Already Started'
              : isSoldOut
                ? 'Sold Out'
                : 'Book Tickets'}
          </button>
        </div>
      </div>

      {isBookOpen && (
        <BookTicketModal
          event={event}
          onClose={() => setIsBookOpen(false)}
          onSuccess={handleBookingSuccess}
          onEventUpdated={(updated) => setEvent(updated)}
        />
      )}
    </div>
  );
}
