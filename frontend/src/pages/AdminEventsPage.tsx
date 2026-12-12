import { useEffect, useState } from 'react';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { AlertBanner } from '../components/AlertBanner';
import { EventFormModal } from '../components/EventFormModal';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useEvents } from '../hooks/useEvents';
import { extractApiErrorMessage } from '../services/api';
import { deleteEvent } from '../services/eventService';
import { formatCurrency, formatDateTime } from '../services/formatters';
import type { EventItem } from '../types';

export function AdminEventsPage() {
  const { events, isLoading, error, setError, fetchEvents } = useEvents(true);

  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string>('');

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  async function handleDelete(eventItem: EventItem) {
    setError('');
    setSuccessMessage('');
    setConfirmDeleteId(null);
    setDeletingId(eventItem.id);
    try {
      await deleteEvent(eventItem.id);
      setSuccessMessage(`Deleted event "${eventItem.name}" (${eventItem.event_code}).`);
      void fetchEvents();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to delete event.'));
    } finally {
      setDeletingId(null);
    }
  }

  function handleSaved(saved: EventItem) {
    const wasEdit = Boolean(editingEvent);
    setIsCreateOpen(false);
    setEditingEvent(null);
    setSuccessMessage(
      wasEdit
        ? `Updated event "${saved.name}".`
        : `Created event "${saved.name}" (${saved.event_code}).`,
    );
    void fetchEvents();
  }

  function handleSeatsUpdated(updated: EventItem) {
    setSeatsEvent(null);
    setSuccessMessage(
      `Updated seats for "${updated.name}". Available seats: ${updated.seats_available}.`,
    );
    void fetchEvents();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Admin Event Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, update, delete events, and allocate additional seats.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          + Create Event
        </button>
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
        <LoadingSpinner label="Loading events..." />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            No events created yet
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Click &ldquo;Create Event&rdquo; to publish your first event.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date & Time</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">
                      {item.event_code}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.venue}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 capitalize text-slate-700">
                      {item.category}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatDateTime(item.date_time)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                      {formatCurrency(item.ticket_price)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                      {item.seats_available}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSeatsEvent(item)}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          + Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingEvent(item)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => handleDelete(item)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                            >
                              {deletingId === item.id ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(isCreateOpen || editingEvent) && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => {
            setIsCreateOpen(false);
            setEditingEvent(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {seatsEvent && (
        <AddSeatsModal
          event={seatsEvent}
          onClose={() => setSeatsEvent(null)}
          onUpdated={handleSeatsUpdated}
        />
      )}
    </div>
  );
}
