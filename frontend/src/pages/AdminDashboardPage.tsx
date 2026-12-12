import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Armchair,
  CalendarDays,
  IndianRupee,
  Pencil,
  Plus,
  Search,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { fetchAdminBookings } from '../api/bookings';
import { getErrorMessage } from '../api/client';
import { addEventSeats, deleteEvent, fetchAdminEvents, fetchAdminStats } from '../api/events';
import { AddSeatsModal, ConfirmDialog } from '../components/ConfirmDialog';
import { AdminSkeleton } from '../components/LoadingSkeletons';
import { useToast } from '../context/ToastContext';
import type { AdminEventSummary, AdminStats, Booking } from '../types';
import { formatCurrency, formatEventDate, formatEventTime, isPastEvent } from '../utils/format';

export function AdminDashboardPage() {
  const { showToast } = useToast();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [events, setEvents] = useState<AdminEventSummary[]>([]);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tableSearch, setTableSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'events' | 'bookings'>('events');

  const [deleteTarget, setDeleteTarget] = useState<AdminEventSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [seatsTarget, setSeatsTarget] = useState<AdminEventSummary | null>(null);
  const [addingSeats, setAddingSeats] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [statsRes, eventsRes, bookingsRes] = await Promise.all([
        fetchAdminStats(),
        fetchAdminEvents(),
        fetchAdminBookings(),
      ]);
      setStats(statsRes);
      setEvents(eventsRes);
      setRecentBookings(bookingsRes);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load admin dashboard data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await deleteEvent(deleteTarget.id);
      showToast(`Deleted event "${deleteTarget.name}"`, 'success');
      setDeleteTarget(null);
      await loadDashboard();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete event'), 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmAddSeats = async (seats: number) => {
    if (!seatsTarget) return;
    try {
      setAddingSeats(true);
      const updated = await addEventSeats(seatsTarget.id, seats);
      showToast(`Added ${seats} seats to "${updated.name}". Now ${updated.availableSeats} available.`, 'success');
      setSeatsTarget(null);
      await loadDashboard();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to add seats'), 'error');
    } finally {
      setAddingSeats(false);
    }
  };

  const filteredEvents = events.filter((ev) => {
    if (!tableSearch.trim()) return true;
    const term = tableSearch.toLowerCase();
    return (
      ev.name.toLowerCase().includes(term) ||
      ev.code.toLowerCase().includes(term) ||
      ev.venue.toLowerCase().includes(term) ||
      ev.category.toLowerCase().includes(term)
    );
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Operations</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Admin Console</h1>
          <p className="mt-1 text-sm text-slate-600">
            Live database metrics, event inventory management, seat releases, and customer bookings.
          </p>
        </div>

        <Link
          to="/admin/events/new"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add New Event
        </Link>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-6">
        {loading || !stats ? (
          <AdminSkeleton />
        ) : (
          <div className="space-y-8">
            {/* Real DB Statistics Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Events</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-brand-600">
                    <CalendarDays className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">{stats.totalEvents}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {stats.upcomingEvents} upcoming · {stats.soldOutEvents} sold out
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Bookings</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Ticket className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">{stats.totalBookings}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {stats.confirmedBookings} confirmed ({stats.totalTicketsSold} seats) · {stats.cancelledBookings}{' '}
                  cancelled
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Available Seats</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Armchair className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">
                  {stats.totalAvailableSeats.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-xs text-slate-500">Across all listed events</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Confirmed Revenue</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <IndianRupee className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">{formatCurrency(stats.totalRevenue)}</p>
                <p className="mt-1 text-xs text-slate-500">Net of cancelled bookings</p>
              </div>
            </div>

            {/* Category Revenue Breakdown */}
            {stats.categoryBreakdown.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">Category Performance</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {stats.categoryBreakdown.map((item) => (
                    <div
                      key={item.category}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">{item.category}</p>
                        <p className="text-xs text-slate-500">
                          {item.eventCount} events · {item.ticketsSold} sold · {item.availableSeats} left
                        </p>
                      </div>
                      <p className="font-mono text-sm font-bold text-slate-900">{formatCurrency(item.revenue)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('events')}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    activeTab === 'events'
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Events Inventory ({events.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('bookings')}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    activeTab === 'bookings'
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Recent Bookings ({recentBookings.length})
                </button>
              </div>

              {activeTab === 'events' && (
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    placeholder="Filter events by code, name, venue..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              )}
            </div>

            {activeTab === 'events' ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3.5">Event</th>
                        <th className="px-4 py-3.5">Date & Venue</th>
                        <th className="px-4 py-3.5">Price</th>
                        <th className="px-4 py-3.5">Seats</th>
                        <th className="px-4 py-3.5">Sold / Revenue</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredEvents.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                            No events match your filter.
                          </td>
                        </tr>
                      ) : (
                        filteredEvents.map((ev) => {
                          const past = isPastEvent(ev.eventDate);
                          const soldOut = ev.availableSeats === 0;
                          return (
                            <tr key={ev.id} className="transition hover:bg-slate-50/70">
                              <td className="px-4 py-3.5">
                                <Link to={`/events/${ev.id}`} className="font-bold text-slate-900 hover:text-brand-600">
                                  {ev.name}
                                </Link>
                                <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                                  <span className="font-mono">{ev.code}</span>
                                  <span>·</span>
                                  <span>{ev.category}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 text-slate-600">
                                <p className="font-medium text-slate-800">
                                  {formatEventDate(ev.eventDate)} · {formatEventTime(ev.eventDate)}
                                </p>
                                <p className="text-xs text-slate-500">{ev.venue}</p>
                              </td>
                              <td className="px-4 py-3.5 font-semibold text-slate-900">{formatCurrency(ev.price)}</td>
                              <td className="px-4 py-3.5 font-mono text-slate-700">
                                {ev.availableSeats}
                                {ev.totalSeats ? <span className="text-slate-400">/{ev.totalSeats}</span> : null}
                              </td>
                              <td className="px-4 py-3.5">
                                <p className="font-semibold text-slate-900">{ev.ticketsSold} tickets</p>
                                <p className="text-xs text-slate-500">{formatCurrency(ev.revenue)}</p>
                              </td>
                              <td className="px-4 py-3.5">
                                {past ? (
                                  <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                                    Past
                                  </span>
                                ) : soldOut ? (
                                  <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                                    Sold Out
                                  </span>
                                ) : (
                                  <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                    Live
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSeatsTarget(ev)}
                                    title="Add seats"
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                                  >
                                    <Armchair className="h-3.5 w-3.5" />
                                    +Seats
                                  </button>
                                  <Link
                                    to={`/admin/events/${ev.id}/edit`}
                                    aria-label={`Edit ${ev.name}`}
                                    className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(ev)}
                                    aria-label={`Delete ${ev.name}`}
                                    className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 transition hover:bg-rose-100"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3.5">Booking ID</th>
                        <th className="px-4 py-3.5">Attendee</th>
                        <th className="px-4 py-3.5">Event</th>
                        <th className="px-4 py-3.5">Qty</th>
                        <th className="px-4 py-3.5">Total</th>
                        <th className="px-4 py-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentBookings.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                            No bookings recorded yet.
                          </td>
                        </tr>
                      ) : (
                        recentBookings.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-mono text-xs text-slate-500">#{b.id.slice(0, 8)}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <Users className="h-3.5 w-3.5 text-slate-400" />
                                <div>
                                  <p className="font-semibold text-slate-900">{b.user?.name ?? 'User'}</p>
                                  <p className="text-xs text-slate-500">{b.user?.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-800">{b.event.name}</td>
                            <td className="px-4 py-3 font-mono">{b.quantity}</td>
                            <td className="px-4 py-3 font-semibold text-slate-900">{formatCurrency(b.totalPrice)}</td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  b.status === 'CONFIRMED'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {b.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}" (${deleteTarget.code})? Events with existing bookings cannot be deleted to preserve booking history.`
            : ''
        }
        confirmLabel="Delete Event"
        cancelLabel="Cancel"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <AddSeatsModal
        open={Boolean(seatsTarget)}
        eventName={seatsTarget?.name ?? ''}
        currentSeats={seatsTarget?.availableSeats ?? 0}
        busy={addingSeats}
        onConfirm={handleConfirmAddSeats}
        onCancel={() => setSeatsTarget(null)}
      />
    </div>
  );
}
