import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertBanner } from '../components/AlertBanner';
import { BookingCard } from '../components/BookingCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useBookings } from '../hooks/useBookings';
import { extractApiErrorMessage } from '../services/api';

export function MyBookingsPage() {
  const {
    bookings,
    isLoading,
    error,
    setError,
    fetchBookings,
    cancelUserBooking,
  } = useBookings();

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');

  useEffect(() => {
    void fetchBookings();
  }, [fetchBookings]);

  async function handleCancelBooking(bookingId: string) {
    setError('');
    setSuccessMessage('');
    setCancellingId(bookingId);
    try {
      const updated = await cancelUserBooking(bookingId);
      setSuccessMessage(
        `Cancelled booking for "${updated.event_name}". ${updated.tickets} seat(s) returned.`,
      );
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to cancel booking.'));
    } finally {
      setCancellingId(null);
    }
  }

  const filteredBookings = bookings.filter((item) =>
    statusFilter === 'all' ? true : item.status === statusFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review your ticket reservations and cancel eligible bookings before the event starts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === tab
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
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

      {isLoading ? (
        <LoadingSpinner label="Loading your bookings..." />
      ) : filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            No bookings found
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Browse upcoming events to reserve your first tickets.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onCancel={handleCancelBooking}
              isCancelling={cancellingId === booking.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
