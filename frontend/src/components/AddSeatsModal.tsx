import { useState, type FormEvent } from 'react';
import { extractApiErrorMessage } from '../services/api';
import { addSeatsToEvent } from '../services/eventService';
import type { EventItem } from '../types';
import { AlertBanner } from './AlertBanner';

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onUpdated: (event: EventItem) => void;
}

export function AddSeatsModal({
  event,
  onClose,
  onUpdated,
}: AddSeatsModalProps) {
  const [seatsInput, setSeatsInput] = useState<string>('25');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const seats = seatsInput ? Number.parseInt(seatsInput, 10) : 0;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (!Number.isInteger(seats) || seats < 1) {
      setError('Please enter a whole number of at least 1 seat.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await addSeatsToEvent(event.id, { seats });
      onUpdated(updated);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to add seats.'));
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
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Add Seats</h2>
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

        <p className="mt-3 text-xs text-slate-600">
          Current seats available:{' '}
          <span className="font-semibold text-slate-900">{event.seats_available}</span>
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && <AlertBanner variant="error" message={error} />}

          <div>
            <label
              htmlFor="add-seats-count"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Seats to Add
            </label>
            <input
              id="add-seats-count"
              type="text"
              inputMode="numeric"
              pattern="[1-9][0-9]*"
              placeholder="1"
              required
              value={seatsInput}
              onChange={(e) => {
                setError('');
                const sanitized = e.target.value
                  .replace(/\D/g, '')
                  .replace(/^0+/, '');
                setSeatsInput(sanitized);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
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
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Updating...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
