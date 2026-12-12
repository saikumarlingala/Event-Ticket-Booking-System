import { Link } from 'react-router-dom';
import { useCurrentTimeMs } from '../hooks/useCurrentTimeMs';
import { formatCurrency, formatDateTime } from '../services/formatters';
import type { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

const CATEGORY_DOTS: Record<EventItem['category'], string> = {
  concert: 'bg-purple-500',
  conference: 'bg-sky-500',
  sports: 'bg-emerald-500',
  theatre: 'bg-amber-500',
  other: 'bg-slate-400',
};

export function EventCard({ event, onBook }: EventCardProps) {
  const nowMs = useCurrentTimeMs();
  const hasStarted = new Date(event.date_time).getTime() <= nowMs;
  const isSoldOut = event.seats_available <= 0;
  const isBookDisabled = hasStarted || isSoldOut;

  let bookLabel = 'Book';
  if (hasStarted) {
    bookLabel = 'Started';
  } else if (isSoldOut) {
    bookLabel = 'Sold out';
  }

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium capitalize text-slate-700">
            <span
              className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOTS[event.category]}`}
              aria-hidden="true"
            />
            {event.category}
          </span>
          <span className="font-mono text-[11px] text-slate-400">{event.event_code}</span>
        </div>

        <h3 className="mt-3.5 text-base font-semibold tracking-tight text-slate-900">
          <Link to={`/events/${event.id}`} className="transition group-hover:text-indigo-600">
            {event.name}
          </Link>
        </h3>

        <div className="mt-3 space-y-1.5 text-xs text-slate-500">
          <p className="truncate font-medium text-slate-700">{event.venue}</p>
          <p>{formatDateTime(event.date_time)}</p>
        </div>
      </div>

      <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-lg font-bold tracking-tight text-slate-900">
            {formatCurrency(event.ticket_price)}
          </p>
          <p
            className={`text-[11px] font-medium ${
              isSoldOut
                ? 'text-rose-600'
                : event.seats_available <= 10
                  ? 'text-amber-600'
                  : 'text-emerald-600'
            }`}
          >
            {isSoldOut ? 'No seats left' : `${event.seats_available} seats left`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/events/${event.id}`}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Details
          </Link>
          <button
            type="button"
            onClick={() => onBook(event)}
            disabled={isBookDisabled}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {bookLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
