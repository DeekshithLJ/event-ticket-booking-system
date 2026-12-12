import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Compass, MapPin, Ticket, XCircle } from 'lucide-react';
import { cancelBooking, fetchMyBookings } from '../api/bookings';
import { getErrorMessage } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventArtwork } from '../components/EventArtwork';
import { BookingsSkeleton } from '../components/LoadingSkeletons';
import { useToast } from '../context/ToastContext';
import type { Booking } from '../types';
import { formatCurrency, formatEventDate, formatEventTime, isPastEvent } from '../utils/format';

type StatusFilter = 'ALL' | 'CONFIRMED' | 'CANCELLED';

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await fetchMyBookings();
        if (active) setBookings(data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Unable to load your bookings'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      const updated = await cancelBooking(cancelTarget.id);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      showToast(`Cancelled booking for ${cancelTarget.event.name}. Seats restored!`, 'success');
      setCancelTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to cancel booking'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
  const cancelledCount = bookings.filter((b) => b.status === 'CANCELLED').length;
  const activeTickets = bookings
    .filter((b) => b.status === 'CONFIRMED')
    .reduce((sum, b) => sum + b.quantity, 0);

  const visibleBookings =
    filter === 'ALL' ? bookings : bookings.filter((b) => b.status === filter);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Your Tickets</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track upcoming passes, review booking history, or cancel before showtime.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          <Compass className="h-4 w-4" />
          Book More Events
        </Link>
      </div>

      {/* Summary Cards */}
      {!loading && bookings.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Confirmed Bookings</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{confirmedCount}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Tickets</p>
            <p className="mt-1 text-2xl font-extrabold text-brand-600">{activeTickets}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Cancelled</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-500">{cancelledCount}</p>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      {!loading && bookings.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {(['ALL', 'CONFIRMED', 'CANCELLED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                filter === tab
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab === 'ALL'
                ? `All (${bookings.length})`
                : tab === 'CONFIRMED'
                  ? `Confirmed (${confirmedCount})`
                  : `Cancelled (${cancelledCount})`}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div role="alert" className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-6">
        {loading ? (
          <BookingsSkeleton />
        ) : bookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <Ticket className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">No bookings yet</h2>
            <p className="mt-2 max-w-md text-sm text-slate-500">
              You haven&apos;t reserved tickets for any upcoming events yet. Explore the catalog and grab your seats!
            </p>
            <Link
              to="/events"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              Explore Upcoming Events
            </Link>
          </div>
        ) : visibleBookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No {filter.toLowerCase()} bookings found.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleBookings.map((booking) => {
              const past = isPastEvent(booking.event.eventDate);
              const isConfirmed = booking.status === 'CONFIRMED';
              const canCancel = isConfirmed && !past;

              return (
                <article
                  key={booking.id}
                  className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:border-slate-300 sm:flex-row sm:items-center"
                >
                  <Link
                    to={`/events/${booking.event.id}`}
                    className="h-28 w-full shrink-0 overflow-hidden rounded-xl sm:h-28 sm:w-40"
                  >
                    <EventArtwork
                      name={booking.event.name}
                      category={booking.event.category}
                      code={booking.event.code}
                      imageUrl={booking.event.imageUrl}
                      compact
                      className="h-full w-full"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isConfirmed ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirmed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600 border border-slate-200">
                          <XCircle className="h-3.5 w-3.5" />
                          Cancelled
                        </span>
                      )}
                      <span className="font-mono text-xs text-slate-400">#{booking.id.slice(0, 8)}</span>
                      <span className="text-xs text-slate-400">· Booked {formatEventDate(booking.bookedAt)}</span>
                    </div>

                    <Link
                      to={`/events/${booking.event.id}`}
                      className="mt-2 block truncate text-lg font-bold text-slate-900 transition hover:text-brand-600"
                    >
                      {booking.event.name}
                    </Link>

                    <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-brand-500" />
                        {formatEventDate(booking.event.eventDate)} · {formatEventTime(booking.event.eventDate)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {booking.event.venue}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-row items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="text-xs font-medium text-slate-500">
                        {booking.quantity} ticket{booking.quantity > 1 ? 's' : ''}
                      </p>
                      <p className="text-lg font-extrabold text-slate-900">{formatCurrency(booking.totalPrice)}</p>
                    </div>

                    {canCancel ? (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                      >
                        Cancel Booking
                      </button>
                    ) : isConfirmed && past ? (
                      <span className="text-xs font-medium text-slate-400">Event started</span>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this booking?"
        description={
          cancelTarget
            ? `You are about to cancel ${cancelTarget.quantity} ticket(s) for "${cancelTarget.event.name}". Those seats will be immediately returned to public inventory.`
            : ''
        }
        confirmLabel="Yes, cancel booking"
        cancelLabel="Keep tickets"
        busy={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
