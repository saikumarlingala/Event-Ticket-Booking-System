import type { Booking, CreateBookingRequest } from '../types';
import { apiClient } from './api';

export async function bookTickets(
  eventId: string,
  payload: CreateBookingRequest,
): Promise<Booking> {
  const response = await apiClient.post<Booking>(
    `/events/${eventId}/book`,
    payload,
  );
  return response.data;
}

export async function getMyBookings(): Promise<Booking[]> {
  const response = await apiClient.get<Booking[]>('/bookings/me');
  return response.data;
}

export async function cancelBooking(bookingId: string): Promise<Booking> {
  const response = await apiClient.post<Booking>(`/bookings/${bookingId}/cancel`);
  return response.data;
}
