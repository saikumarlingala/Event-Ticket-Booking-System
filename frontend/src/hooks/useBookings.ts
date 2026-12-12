import { useCallback, useState } from 'react';
import { extractApiErrorMessage } from '../services/api';
import * as bookingService from '../services/bookingService';
import type { Booking } from '../types';

export function useBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await bookingService.getMyBookings();
      setBookings(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load your bookings.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const cancelUserBooking = useCallback(async (bookingId: string): Promise<Booking> => {
    const updated = await bookingService.cancelBooking(bookingId);
    setBookings((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
    return updated;
  }, []);

  return {
    bookings,
    isLoading,
    error,
    setError,
    fetchBookings,
    cancelUserBooking,
  };
}
