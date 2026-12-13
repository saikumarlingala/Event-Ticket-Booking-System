import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertBanner } from '../components/AlertBanner';
import { BookTicketModal } from '../components/BookTicketModal';
import { EventCard } from '../components/EventCard';
import { EventFilters } from '../components/EventFilters';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { useEvents } from '../hooks/useEvents';
import { getHealthStatus } from '../services/healthService';
import type { Booking, EventItem, EventSearchParams, HealthCheckResponse } from '../types';

const INITIAL_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  start_date: '',
  end_date: '',
  min_price: '',
  max_price: '',
};

export function HomePage() {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const { events, isLoading, error, setError, fetchEvents } = useEvents(false);

  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const appliedFiltersRef = useRef<EventSearchParams>(INITIAL_FILTERS);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);

  useEffect(() => {
    appliedFiltersRef.current = appliedFilters;
  }, [appliedFilters]);

  useEffect(() => {
    void getHealthStatus()
      .then((data) => setHealth(data))
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    void fetchEvents(appliedFiltersRef.current);

    const intervalId = window.setInterval(() => {
      void fetchEvents(appliedFiltersRef.current, { silent: true });
    }, 5000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isAuthenticated, fetchEvents]);

  function handleSearch() {
    setAppliedFilters(filters);
    void fetchEvents(filters);
  }

  function handleReset() {
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    void fetchEvents();
  }

  function handleBookingSuccess(booking: Booking) {
    setSelectedEvent(null);
    setSuccessMessage(
      `Confirmed ${booking.tickets} ticket(s) for "${booking.event_name}".`,
    );
    void fetchEvents(appliedFiltersRef.current);
  }

  if (authLoading) {
    return <LoadingSpinner label="Loading workspace..." />;
  }

  if (!isAuthenticated) {
    return (
      <div className="space-y-10 py-4">
        <section className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-[0_1px_4px_rgba(15,23,42,0.04)] sm:p-14">
          <div className="max-w-2xl space-y-6">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                <span
                  className={`h-2 w-2 rounded-full ${
                    health ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                  aria-hidden="true"
                />
                {health ? 'API Connected' : 'EventHub Platform'}
              </span>
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Live events, effortlessly booked.
            </h1>
            <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
              Browse upcoming concerts, conferences, sports, and theatre shows. Reserve
              your seats in real time with locked-in pricing and instant cancellation.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/register"
                className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-600"
              >
                Create free account
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Sign in
              </Link>
            </div>
          </div>

          <div className="mt-12 grid gap-6 border-t border-slate-100 pt-8 sm:grid-cols-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Instant Discovery</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">
                Search upcoming events by name, venue, category, date window, or price.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Atomic Reservations</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">
                Real-time seat locking prevents overbooking and preserves your checkout price.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Simple Cancellations</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">
                Cancel eligible bookings any time before showtime to return seats immediately.
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Signed in as <span className="font-medium text-slate-700">{user?.name}</span>
          </p>
        </div>

        <Link
          to="/bookings"
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          My Bookings
        </Link>
      </div>

      {successMessage && (
        <AlertBanner
          variant="success"
          message={successMessage}
          onDismiss={() => setSuccessMessage('')}
        />
      )}
      {error && (
        <AlertBanner
          variant="error"
          message={error}
          onDismiss={() => setError('')}
        />
      )}

      <EventFilters
        filters={filters}
        onChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
        isLoading={isLoading}
      />

      {isLoading ? (
        <LoadingSpinner label="Loading upcoming events..." />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-14 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            No upcoming events match your search
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your filters or check back soon for new listings.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((item) => (
            <EventCard
              key={item.id}
              event={item}
              onBook={(evt) => setSelectedEvent(evt)}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookTicketModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onSuccess={handleBookingSuccess}
          onEventUpdated={() => {
            void fetchEvents(appliedFiltersRef.current, { silent: true });
          }}
        />
      )}
    </div>
  );
}
