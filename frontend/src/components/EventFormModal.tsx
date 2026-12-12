import { useState, type FormEvent } from 'react';
import { extractApiErrorMessage } from '../services/api';
import { createEvent, updateEvent } from '../services/eventService';
import { toDateTimeLocalValue } from '../services/formatters';
import type { EventCategory, EventItem } from '../types';
import { AlertBanner } from './AlertBanner';

interface EventFormModalProps {
  initialEvent?: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

const CATEGORIES: EventCategory[] = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'other',
];

export function EventFormModal({
  initialEvent = null,
  onClose,
  onSaved,
}: EventFormModalProps) {
  const isEditing = Boolean(initialEvent);

  const [eventCode, setEventCode] = useState<string>(initialEvent?.event_code ?? '');
  const [name, setName] = useState<string>(initialEvent?.name ?? '');
  const [venue, setVenue] = useState<string>(initialEvent?.venue ?? '');
  const [category, setCategory] = useState<EventCategory>(
    initialEvent?.category ?? 'concert',
  );
  const [dateTime, setDateTime] = useState<string>(
    toDateTimeLocalValue(initialEvent?.date_time),
  );
  const [ticketPrice, setTicketPrice] = useState<string>(
    initialEvent ? String(initialEvent.ticket_price) : '25',
  );
  const [seatsAvailable, setSeatsAvailable] = useState<string>(
    initialEvent ? String(initialEvent.seats_available) : '100',
  );

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    const parsedPrice = Number(ticketPrice);
    const parsedSeats = Number(seatsAvailable);

    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Ticket price must be 0 or greater.');
      return;
    }
    if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
      setError('Seats available must be a non-negative whole number.');
      return;
    }
    if (!dateTime) {
      setError('Event date and time is required.');
      return;
    }

    const isoDate = new Date(dateTime).toISOString();

    setIsSubmitting(true);
    try {
      const saved = isEditing && initialEvent
        ? await updateEvent(initialEvent.id, {
            event_code: eventCode,
            name,
            venue,
            category,
            date_time: isoDate,
            ticket_price: parsedPrice,
            seats_available: parsedSeats,
          })
        : await createEvent({
            event_code: eventCode,
            name,
            venue,
            category,
            date_time: isoDate,
            ticket_price: parsedPrice,
            seats_available: parsedSeats,
          });
      onSaved(saved);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to save event.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            {isEditing ? 'Update Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && <AlertBanner variant="error" message={error} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="event-code"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Event Code
              </label>
              <input
                id="event-code"
                type="text"
                required
                placeholder="EVT-2026"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="event-category"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Category
              </label>
              <select
                id="event-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="event-name"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Event Name
            </label>
            <input
              id="event-name"
              type="text"
              required
              placeholder="Summer Music Festival"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label
              htmlFor="event-venue"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Venue
            </label>
            <input
              id="event-venue"
              type="text"
              required
              placeholder="Grand City Arena"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label
              htmlFor="event-datetime"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Date & Time
            </label>
            <input
              id="event-datetime"
              type="datetime-local"
              required
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="event-price"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Ticket Price ($)
              </label>
              <input
                id="event-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="event-seats"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Seats Available
              </label>
              <input
                id="event-seats"
                type="number"
                min="0"
                step="1"
                required
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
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
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
