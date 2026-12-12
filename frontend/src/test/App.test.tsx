import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth';
import * as bookingsApi from '../api/bookings';
import * as eventsApi from '../api/events';
import { EventCard } from '../components/EventCard';
import { AdminRoute } from '../components/ProtectedRoute';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { EventDetailsPage } from '../pages/EventDetailsPage';
import { EventsDashboardPage } from '../pages/EventsDashboardPage';
import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../pages/LoginPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { RegisterPage } from '../pages/RegisterPage';
import type { Booking, Event } from '../types';

vi.mock('../api/events');
vi.mock('../api/bookings');
vi.mock('../api/auth');

const sampleEvent: Event = {
  id: 'evt-1',
  code: 'EVT-101',
  name: 'Indie Nights',
  venue: 'Riverside Arena',
  category: 'Music',
  description: 'Four breakthrough indie bands by the river.',
  imageUrl: null,
  eventDate: '2099-05-01T18:00:00.000Z',
  price: 500,
  availableSeats: 25,
  totalSeats: 50,
};

const sampleBooking: Booking = {
  id: 'bkg-12345678',
  userId: 'user-1',
  eventId: 'evt-1',
  quantity: 2,
  totalPrice: 1000,
  status: 'CONFIRMED',
  bookedAt: '2026-12-01T10:00:00.000Z',
  event: sampleEvent,
};

function renderWithProviders(ui: React.ReactElement, initialRoute = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <ToastProvider>
        <AuthProvider>{ui}</AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
});

describe('StagePass Frontend Components & Flows', () => {
  it('renders EventCard with event metadata, seats, and sold-out state', () => {
    const { rerender } = render(
      <MemoryRouter>
        <EventCard event={sampleEvent} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'Indie Nights' })).toBeInTheDocument();
    expect(screen.getByText('Riverside Arena')).toBeInTheDocument();
    expect(screen.getByText('25 seats available')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <EventCard event={{ ...sampleEvent, availableSeats: 0 }} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Sold Out')).toBeInTheDocument();
  });

  it('loads and displays featured events and categories on LandingPage', async () => {
    vi.mocked(eventsApi.fetchEvents).mockResolvedValue({ items: [sampleEvent], total: 1 });
    vi.mocked(eventsApi.fetchEventCategories).mockResolvedValue(['Music', 'Tech']);

    renderWithProviders(<LandingPage />);

    const headings = await screen.findAllByRole('heading', { name: 'Indie Nights' });
    expect(headings.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: /^Music$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Tech$/i })).toBeInTheDocument();
  });

  it('filters events and handles empty states on EventsDashboardPage', async () => {
    vi.mocked(eventsApi.fetchEventCategories).mockResolvedValue(['Music']);
    vi.mocked(eventsApi.fetchEvents).mockResolvedValue({ items: [], total: 0 });

    renderWithProviders(<EventsDashboardPage />, '/events?q=Nothing');

    expect(await screen.findByText('No matching events found')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reset all filters/i })).toBeInTheDocument();
  });

  it('updates total price and submits a booking on EventDetailsPage', async () => {
    localStorage.setItem('stagepass_token', 'valid-token');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 'user-1', name: 'Asha', email: 'asha@example.com', role: 'USER' }),
    );
    vi.mocked(authApi.fetchCurrentUser).mockResolvedValue({
      id: 'user-1',
      name: 'Asha',
      email: 'asha@example.com',
      role: 'USER',
    });
    vi.mocked(eventsApi.fetchEventById).mockResolvedValue(sampleEvent);
    vi.mocked(bookingsApi.bookTickets).mockResolvedValue({
      ...sampleBooking,
      event: { ...sampleEvent, availableSeats: 23 },
    });

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/events/:id" element={<EventDetailsPage />} />
      </Routes>,
      '/events/evt-1',
    );

    expect(await screen.findByRole('heading', { name: 'Indie Nights' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Increase quantity/i }));
    expect(screen.getByRole('button', { name: /Book 2 Tickets/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Book 2 Tickets/i }));
    await waitFor(() => {
      expect(bookingsApi.bookTickets).toHaveBeenCalledWith('evt-1', 2);
    });
    expect(await screen.findByText(/Booking Confirmed/i)).toBeInTheDocument();
  });

  it('lists bookings and confirms cancellation on MyBookingsPage', async () => {
    localStorage.setItem('stagepass_token', 'valid-token');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 'user-1', name: 'Asha', email: 'asha@example.com', role: 'USER' }),
    );
    vi.mocked(authApi.fetchCurrentUser).mockResolvedValue({
      id: 'user-1',
      name: 'Asha',
      email: 'asha@example.com',
      role: 'USER',
    });
    vi.mocked(bookingsApi.fetchMyBookings).mockResolvedValue([sampleBooking]);
    vi.mocked(bookingsApi.cancelBooking).mockResolvedValue({
      ...sampleBooking,
      status: 'CANCELLED',
    });

    const user = userEvent.setup();
    renderWithProviders(<MyBookingsPage />);

    expect(await screen.findByText('Indie Nights')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Cancel Booking/i }));
    expect(screen.getByText(/Cancel this booking\?/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Yes, cancel booking/i }));
    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith('bkg-12345678');
    });
  });

  it('validates LoginPage form and blocks non-admin users from AdminRoute', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, '/login');
    await user.click(screen.getByRole('button', { name: /Sign in/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/enter both/i);

    localStorage.setItem('stagepass_token', 'valid-token');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 'user-1', name: 'Asha', email: 'asha@example.com', role: 'USER' }),
    );
    vi.mocked(authApi.fetchCurrentUser).mockResolvedValue({
      id: 'user-1',
      name: 'Asha',
      email: 'asha@example.com',
      role: 'USER',
    });

    renderWithProviders(
      <AdminRoute>
        <div>Secret Admin Area</div>
      </AdminRoute>,
      '/admin',
    );
    expect(await screen.findByText('Admin Access Required')).toBeInTheDocument();
  });

  it('renders NotFoundPage for unknown paths', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );
    expect(screen.getByText('Page not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Browse Events/i })).toBeInTheDocument();
  });

  it('validates password mismatch on RegisterPage', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, '/register');
    await user.type(screen.getByLabelText(/Full name/i), 'Ravi');
    await user.type(screen.getByLabelText(/Email address/i), 'ravi@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'Passw0rd!');
    await user.type(screen.getByLabelText(/Confirm password/i), 'Different!');
    await user.click(screen.getByRole('button', { name: /Create account/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/do not match/i);
  });

  it('loads real database stats and opens Add Seats modal on AdminDashboardPage', async () => {
    vi.mocked(eventsApi.fetchAdminStats).mockResolvedValue({
      totalEvents: 4,
      upcomingEvents: 3,
      pastEvents: 1,
      soldOutEvents: 0,
      totalAvailableSeats: 240,
      totalBookings: 12,
      confirmedBookings: 10,
      cancelledBookings: 2,
      totalTicketsSold: 30,
      totalRevenue: 15000,
      categoryBreakdown: [
        { category: 'Music', eventCount: 2, availableSeats: 100, ticketsSold: 20, revenue: 10000 },
      ],
    });
    vi.mocked(eventsApi.fetchAdminEvents).mockResolvedValue([
      { ...sampleEvent, confirmedBookings: 5, ticketsSold: 20, revenue: 10000 },
    ]);
    vi.mocked(bookingsApi.fetchAdminBookings).mockResolvedValue([sampleBooking]);
    vi.mocked(eventsApi.addEventSeats).mockResolvedValue({ ...sampleEvent, availableSeats: 45 });

    const user = userEvent.setup();
    renderWithProviders(<AdminDashboardPage />, '/admin');

    expect(await screen.findByText('₹15,000')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /\+Seats/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Add Seats/i }));

    await waitFor(() => {
      expect(eventsApi.addEventSeats).toHaveBeenCalledWith('evt-1', 20);
    });
  });
});
