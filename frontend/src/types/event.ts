export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre' | 'other';

export interface EventItem {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: EventCategory;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export interface CreateEventRequest {
  event_code: string;
  name: string;
  venue: string;
  category: EventCategory;
  date_time: string;
  ticket_price: number;
  seats_available: number;
}

export interface UpdateEventRequest {
  event_code?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  date_time?: string;
  ticket_price?: number;
  seats_available?: number;
}

export interface AddSeatsRequest {
  seats: number;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  start_date?: string;
  end_date?: string;
  min_price?: string;
  max_price?: string;
  include_past?: boolean;
}
