import { apiClient } from './client';
import type { AdminEventSummary, AdminStats, Event, EventFilterParams, EventPayload } from '../types';

export interface PaginatedEventsResult {
  items: Event[];
  total: number;
}

export async function fetchEvents(params?: EventFilterParams): Promise<PaginatedEventsResult> {
  const cleanParams: Record<string, string | number> = {};
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        cleanParams[key] = value;
      }
    });
  }
  const hasFilters = Object.keys(cleanParams).some((k) => !['sort', 'page', 'limit'].includes(k));
  const endpoint = hasFilters ? '/events/search' : '/events';
  const response = await apiClient.get<Event[]>(endpoint, { params: cleanParams });
  const headerTotal = Number(response.headers['x-total-count']);
  const total = Number.isFinite(headerTotal) ? headerTotal : response.data.length;
  return { items: response.data, total };
}

export async function fetchEventCategories(): Promise<string[]> {
  const { data } = await apiClient.get<string[]>('/events/categories');
  return data;
}

export async function fetchEventById(id: string): Promise<Event> {
  const { data } = await apiClient.get<Event>(`/events/${id}`);
  return data;
}

export async function fetchAdminEvents(): Promise<AdminEventSummary[]> {
  const { data } = await apiClient.get<AdminEventSummary[]>('/events/admin/all');
  return data;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const { data } = await apiClient.get<AdminStats>('/events/admin/stats');
  return data;
}

export async function createEvent(payload: EventPayload): Promise<Event> {
  const { data } = await apiClient.post<Event>('/events', payload);
  return data;
}

export async function updateEvent(id: string, payload: Partial<Omit<EventPayload, 'availableSeats'>>): Promise<Event> {
  const { data } = await apiClient.put<Event>(`/events/${id}`, payload);
  return data;
}

export async function deleteEvent(id: string): Promise<void> {
  await apiClient.delete(`/events/${id}`);
}

export async function addEventSeats(id: string, seats: number): Promise<Event> {
  const { data } = await apiClient.post<Event>(`/events/${id}/add-seats`, { seats });
  return data;
}
