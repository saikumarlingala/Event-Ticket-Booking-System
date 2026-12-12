import { useCallback, useState } from 'react';
import { extractApiErrorMessage } from '../services/api';
import * as eventService from '../services/eventService';
import type { EventItem, EventSearchParams } from '../types';

function hasActiveFilters(filters: EventSearchParams): boolean {
  return Boolean(
    filters.name?.trim() ||
      filters.venue?.trim() ||
      filters.category ||
      filters.start_date ||
      filters.end_date ||
      filters.min_price ||
      filters.max_price,
  );
}

export function useEvents(includePast = false) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const fetchEvents = useCallback(
    async (filters?: EventSearchParams) => {
      setIsLoading(true);
      setError('');
      try {
        const data =
          filters && hasActiveFilters(filters)
            ? await eventService.searchEvents({ ...filters, include_past: includePast })
            : await eventService.getEvents(includePast);
        setEvents(data);
      } catch (err) {
        setError(extractApiErrorMessage(err, 'Failed to load events.'));
      } finally {
        setIsLoading(false);
      }
    },
    [includePast],
  );

  return {
    events,
    isLoading,
    error,
    setError,
    fetchEvents,
  };
}
