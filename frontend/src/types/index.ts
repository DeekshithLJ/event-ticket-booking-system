export type Role = 'ADMIN' | 'USER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Event {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  description?: string | null;
  imageUrl?: string | null;
  eventDate: string;
  price: string | number;
  availableSeats: number;
  totalSeats?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminEventSummary extends Event {
  confirmedBookings: number;
  ticketsSold: number;
  revenue: number;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  quantity: number;
  totalPrice: string | number;
  status: BookingStatus;
  bookedAt: string;
  updatedAt?: string;
  event: Event;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface CategoryBreakdown {
  category: string;
  eventCount: number;
  availableSeats: number;
  ticketsSold: number;
  revenue: number;
}

export interface AdminStats {
  totalEvents: number;
  upcomingEvents: number;
  pastEvents: number;
  soldOutEvents: number;
  totalAvailableSeats: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalTicketsSold: number;
  totalRevenue: number;
  categoryBreakdown: CategoryBreakdown[];
}

export type EventSort = 'date_asc' | 'date_desc' | 'price_asc' | 'price_desc' | 'seats_desc';

export interface EventFilterParams {
  q?: string;
  name?: string;
  category?: string;
  venue?: string;
  from?: string;
  to?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  sort?: EventSort;
  page?: number;
  limit?: number;
}

export interface EventPayload {
  code: string;
  name: string;
  venue: string;
  category: string;
  description?: string | null;
  imageUrl?: string | null;
  eventDate: string;
  price: number;
  availableSeats?: number;
}
