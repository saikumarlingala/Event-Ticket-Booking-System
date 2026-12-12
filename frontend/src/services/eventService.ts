import type {
  AddSeatsRequest,
  CreateEventRequest,
  EventItem,
  EventSearchParams,
  UpdateEventRequest,
} from '../types';
import { apiClient } from './api';

export async function getEvents(includePast = false): Promise<EventItem[]> {
  const response = await apiClient.get<EventItem[]>('/events', {
    params: includePast ? { include_past: true } : undefined,
  });
  return response.data;
}

export async function searchEvents(params: EventSearchParams): Promise<EventItem[]> {
  const queryParams: Record<string, string | number | boolean> = {};

  if (params.name?.trim()) queryParams.name = params.name.trim();
  if (params.venue?.trim()) queryParams.venue = params.venue.trim();
  if (params.category) queryParams.category = params.category;
  if (params.start_date) {
    queryParams.start_date = new Date(params.start_date).toISOString();
  }
  if (params.end_date) {
    queryParams.end_date = new Date(params.end_date).toISOString();
  }
  if (params.min_price !== undefined && params.min_price !== '') {
    queryParams.min_price = Number(params.min_price);
  }
  if (params.max_price !== undefined && params.max_price !== '') {
    queryParams.max_price = Number(params.max_price);
  }
  if (params.include_past) {
    queryParams.include_past = true;
  }

  const response = await apiClient.get<EventItem[]>('/events/search', {
    params: queryParams,
  });
  return response.data;
}

export async function getEventById(eventId: string): Promise<EventItem> {
  const response = await apiClient.get<EventItem>(`/events/${eventId}`);
  return response.data;
}

export async function createEvent(payload: CreateEventRequest): Promise<EventItem> {
  const response = await apiClient.post<EventItem>('/events', payload);
  return response.data;
}

export async function updateEvent(
  eventId: string,
  payload: UpdateEventRequest,
): Promise<EventItem> {
  const response = await apiClient.put<EventItem>(`/events/${eventId}`, payload);
  return response.data;
}

export async function deleteEvent(eventId: string): Promise<void> {
  await apiClient.delete(`/events/${eventId}`);
}

export async function addSeatsToEvent(
  eventId: string,
  payload: AddSeatsRequest,
): Promise<EventItem> {
  const response = await apiClient.post<EventItem>(
    `/events/${eventId}/add-seats`,
    payload,
  );
  return response.data;
}
