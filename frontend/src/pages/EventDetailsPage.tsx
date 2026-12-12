import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { bookTickets } from '../api/bookings';
import { getErrorMessage } from '../api/client';
import { fetchEventById } from '../api/events';
import { EventArtwork } from '../components/EventArtwork';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Booking, Event } from '../types';
import {
  formatCurrency,
  formatDateTimeLong,
  formatEventTime,
  getCategoryTheme,
  isPastEvent,
} from '../utils/format';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await fetchEventById(id);
        if (active) setEvent(data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Event not found'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-72 w-full rounded-3xl skeleton-shimmer" />
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="h-64 rounded-2xl skeleton-shimmer lg:col-span-2" />
          <div className="h-64 rounded-2xl skeleton-shimmer" />
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Event unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">{error || 'This event could not be found.'}</p>
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const theme = getCategoryTheme(event.category);
  const past = isPastEvent(event.eventDate);
  const soldOut = event.availableSeats <= 0;
  const maxSelectable = Math.max(1, event.availableSeats);
  const unitPrice = Number(event.price);
  const totalCost = unitPrice * quantity;
  const capacity = event.totalSeats && event.totalSeats >= event.availableSeats ? event.totalSeats : null;
  const remainingPct = capacity ? Math.max(0, Math.min(100, Math.round((event.availableSeats / capacity) * 100))) : null;

  const adjustQuantity = (next: number) => {
    const clamped = Math.max(1, Math.min(maxSelectable, next));
    setQuantity(clamped);
  };

  const handleBook = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    try {
      setBookingBusy(true);
      const booking = await bookTickets(event.id, quantity);
      setConfirmedBooking(booking);
      setEvent((prev) => (prev ? { ...prev, availableSeats: booking.event.availableSeats } : prev));
      setQuantity(1);
      showToast(`Confirmed ${booking.quantity} ticket(s) for ${event.name}!`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not complete booking'), 'error');
      // Refresh event seats in case another buyer booked simultaneously
      fetchEventById(event.id)
        .then(setEvent)
        .catch(() => {});
    } finally {
      setBookingBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all events
      </Link>

      {/* Banner */}
      <div className="mt-5 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
        <div className="relative h-64 w-full sm:h-80">
          <EventArtwork
            name={event.name}
            category={event.category}
            code={event.code}
            imageUrl={event.imageUrl}
            className="h-full w-full"
          />
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 sm:bottom-6 sm:left-6 sm:right-6">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold shadow-sm ${theme.badgeBg} ${theme.badgeText}`}
              >
                {event.category}
              </span>
              <span className="rounded-full bg-slate-950/75 px-3 py-1 font-mono text-xs font-semibold text-white backdrop-blur-sm">
                {event.code}
              </span>
            </div>
            {past ? (
              <span className="rounded-full bg-slate-900/90 px-3 py-1 text-xs font-semibold text-slate-200">
                Event Concluded
              </span>
            ) : soldOut ? (
              <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white">Sold Out</span>
            ) : (
              <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                {event.availableSeats} Seats Available
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Content + Booking Sidebar */}
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Left Details */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{event.name}</h1>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                  <Calendar className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Date & Time</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">{formatDateTimeLong(event.eventDate)}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    Doors open at {formatEventTime(event.eventDate)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                  <MapPin className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Venue</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">{event.venue}</p>
                  <p className="mt-0.5 text-xs text-slate-500">Instant digital pass · Entry with Booking ID</p>
                </div>
              </div>
            </div>

            <div className="mt-7 border-t border-slate-100 pt-6">
              <h2 className="text-lg font-bold text-slate-900">About this event</h2>
              <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base">
                {event.description?.trim()
                  ? event.description
                  : `Join fellow attendees for ${event.name} at ${event.venue}. Reserve your seats early to lock in availability with full self-service cancellation support before showtime.`}
              </p>
            </div>
          </div>

          {/* Booking Confirmation Feedback */}
          {confirmedBooking && (
            <div
              role="status"
              className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm animate-fade-up"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                    <CheckCircle2 className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Booking Confirmed</p>
                    <h3 className="mt-0.5 text-lg font-bold text-emerald-950">
                      {confirmedBooking.quantity} ticket{confirmedBooking.quantity > 1 ? 's' : ''} reserved!
                    </h3>
                    <p className="mt-1 text-sm text-emerald-800">
                      Reference <span className="font-mono font-semibold">{confirmedBooking.id.slice(0, 8)}</span> ·
                      Total paid {formatCurrency(confirmedBooking.totalPrice)}
                    </p>
                  </div>
                </div>
                <Link
                  to="/bookings"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
                >
                  <Ticket className="h-4 w-4" />
                  View My Bookings
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right Booking Box */}
        <aside className="lg:col-span-1">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Ticket Price</p>
                <p className="mt-1 text-3xl font-extrabold text-slate-900">{formatCurrency(unitPrice)}</p>
              </div>
              <span className="text-xs font-medium text-slate-500">per seat</span>
            </div>

            {/* Availability */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-600">Available seats</span>
                <span className="font-bold text-slate-900">{event.availableSeats}</span>
              </div>
              {remainingPct !== null && (
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      soldOut ? 'bg-slate-300' : event.availableSeats <= 10 ? 'bg-rose-500' : 'bg-brand-600'
                    }`}
                    style={{ width: `${soldOut ? 0 : Math.max(4, remainingPct)}%` }}
                  />
                </div>
              )}
            </div>

            {/* Quantity Selector */}
            {!past && !soldOut && (
              <div className="mt-6">
                <label htmlFor="ticket-quantity" className="block text-sm font-semibold text-slate-700">
                  Select quantity
                </label>
                <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-1.5">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1 || bookingBusy}
                    onClick={() => adjustQuantity(quantity - 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="ticket-quantity"
                    type="number"
                    min={1}
                    max={maxSelectable}
                    value={quantity}
                    onChange={(e) => adjustQuantity(Number(e.target.value) || 1)}
                    className="w-20 bg-transparent text-center font-mono text-base font-bold text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= maxSelectable || bookingBusy}
                    onClick={() => adjustQuantity(quantity + 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 space-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {quantity} × {formatCurrency(unitPrice)}
                    </span>
                    <span>{formatCurrency(totalCost)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                    <span>Total</span>
                    <span>{formatCurrency(totalCost)}</span>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={past || soldOut || bookingBusy}
              onClick={handleBook}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              <Ticket className="h-4 w-4" />
              {past
                ? 'Event Has Started'
                : soldOut
                  ? 'Sold Out'
                  : bookingBusy
                    ? 'Confirming Reservation...'
                    : isAuthenticated
                      ? `Book ${quantity} Ticket${quantity > 1 ? 's' : ''}`
                      : 'Sign in to Book'}
            </button>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Protected by atomic transaction locking
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
