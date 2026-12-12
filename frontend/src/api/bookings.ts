import { apiClient } from './client';
import type { Booking } from '../types';

export async function bookTickets(eventId: string, quantity: number): Promise<Booking> {
  const { data } = await apiClient.post<Booking>(`/events/${eventId}/book`, { quantity });
  return data;
}

export async function fetchMyBookings(): Promise<Booking[]> {
  const { data } = await apiClient.get<Booking[]>('/bookings/me');
  return data;
}

export async function fetchAdminBookings(): Promise<Booking[]> {
  const { data } = await apiClient.get<Booking[]>('/bookings/admin');
  return data;
}

export async function cancelBooking(bookingId: string): Promise<Booking> {
  const { data } = await apiClient.post<Booking>(`/bookings/${bookingId}/cancel`);
  return data;
}
