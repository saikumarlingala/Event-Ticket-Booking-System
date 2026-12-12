export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: string;
  user_id: string;
  event_id: string;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_date_time: string;
  tickets: number;
  unit_price: number;
  total_price: number;
  booked_at: string;
  cancelled_at: string | null;
  status: BookingStatus;
  can_cancel: boolean;
}

export interface CreateBookingRequest {
  tickets: number;
}
