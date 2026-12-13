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

interface FetchOptions {
  silent?: boolean;
}

export function useEvents(includePast = false) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const fetchEvents = useCallback(
    async (filters?: EventSearchParams, options?: FetchOptions) => {
      const silent = options?.silent ?? false;
      if (!silent) {
        setIsLoading(true);
        setError('');
      }
      try {
        const data =
          filters && hasActiveFilters(filters)
            ? await eventService.searchEvents({ ...filters, include_past: includePast })
            : await eventService.getEvents(includePast);
        setEvents(data);
      } catch (err) {
        if (!silent) {
          setError(extractApiErrorMessage(err, 'Failed to load events.'));
        }
      } finally {
        if (!silent) {
          setIsLoading(false);
        }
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
