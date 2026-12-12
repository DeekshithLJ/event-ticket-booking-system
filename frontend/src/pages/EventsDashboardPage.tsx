import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, ChevronLeft, ChevronRight, Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { fetchEventCategories, fetchEvents } from '../api/events';
import { EventCard } from '../components/EventCard';
import { EventCardSkeleton } from '../components/LoadingSkeletons';
import type { Event, EventSort } from '../types';

const PAGE_SIZE = 9;

export function EventsDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(() => searchParams.get('q') ?? '');
  const [category, setCategory] = useState(() => searchParams.get('category') ?? '');
  const [venue, setVenue] = useState(() => searchParams.get('venue') ?? '');
  const [from, setFrom] = useState(() => searchParams.get('from') ?? '');
  const [to, setTo] = useState(() => searchParams.get('to') ?? '');
  const [minPrice, setMinPrice] = useState(() => searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(() => searchParams.get('maxPrice') ?? '');
  const [sort, setSort] = useState<EventSort>(() => (searchParams.get('sort') as EventSort) || 'date_asc');
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));

  const [events, setEvents] = useState<Event[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  // Sync URL query params if navigated from LandingPage or Footer
  useEffect(() => {
    setQ(searchParams.get('q') ?? '');
    setCategory(searchParams.get('category') ?? '');
    setVenue(searchParams.get('venue') ?? '');
    setFrom(searchParams.get('from') ?? '');
    setTo(searchParams.get('to') ?? '');
    setMinPrice(searchParams.get('minPrice') ?? '');
    setMaxPrice(searchParams.get('maxPrice') ?? '');
    setSort(((searchParams.get('sort') as EventSort) || 'date_asc'));
    setPage(Math.max(1, Number(searchParams.get('page')) || 1));
  }, [searchParams]);

  useEffect(() => {
    fetchEventCategories()
      .then(setCategories)
      .catch(() => {
        // Categories are optional enhancement
      });
  }, []);

  const syncUrlAndFetch = useCallback(
    async (overrides?: Partial<{
      q: string;
      category: string;
      venue: string;
      from: string;
      to: string;
      minPrice: string;
      maxPrice: string;
      sort: EventSort;
      page: number;
    }>) => {
      const next = {
        q: overrides?.q ?? q,
        category: overrides?.category ?? category,
        venue: overrides?.venue ?? venue,
        from: overrides?.from ?? from,
        to: overrides?.to ?? to,
        minPrice: overrides?.minPrice ?? minPrice,
        maxPrice: overrides?.maxPrice ?? maxPrice,
        sort: overrides?.sort ?? sort,
        page: overrides?.page ?? page,
      };

      const params = new URLSearchParams();
      if (next.q.trim()) params.set('q', next.q.trim());
      if (next.category) params.set('category', next.category);
      if (next.venue.trim()) params.set('venue', next.venue.trim());
      if (next.from) params.set('from', next.from);
      if (next.to) params.set('to', next.to);
      if (next.minPrice !== '') params.set('minPrice', next.minPrice);
      if (next.maxPrice !== '') params.set('maxPrice', next.maxPrice);
      if (next.sort !== 'date_asc') params.set('sort', next.sort);
      if (next.page > 1) params.set('page', String(next.page));

      setSearchParams(params, { replace: true });
    },
    [q, category, venue, from, to, minPrice, maxPrice, sort, page, setSearchParams],
  );

  useEffect(() => {
    let active = true;
    const loadEvents = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await fetchEvents({
          q: searchParams.get('q') ?? undefined,
          category: searchParams.get('category') ?? undefined,
          venue: searchParams.get('venue') ?? undefined,
          from: searchParams.get('from') ?? undefined,
          to: searchParams.get('to') ?? undefined,
          minPrice: searchParams.get('minPrice') ?? undefined,
          maxPrice: searchParams.get('maxPrice') ?? undefined,
          sort: (searchParams.get('sort') as EventSort) || 'date_asc',
          page: Math.max(1, Number(searchParams.get('page')) || 1),
          limit: PAGE_SIZE,
        });
        if (!active) return;
        setEvents(res.items);
        setTotal(res.total);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load events'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadEvents();
    return () => {
      active = false;
    };
  }, [searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    syncUrlAndFetch({ page: 1 });
  };

  const handleResetFilters = () => {
    setQ('');
    setCategory('');
    setVenue('');
    setFrom('');
    setTo('');
    setMinPrice('');
    setMaxPrice('');
    setSort('date_asc');
    setPage(1);
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const hasActiveFilters = Boolean(q || category || venue || from || to || minPrice || maxPrice || sort !== 'date_asc');
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Live Catalog</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Upcoming Events</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Search by title, venue, or category — real-time seats updated on every booking.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowFiltersMobile((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="sr-only">
              Sort events
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => {
                const nextSort = e.target.value as EventSort;
                setSort(nextSort);
                syncUrlAndFetch({ sort: nextSort, page: 1 });
              }}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="date_asc">Soonest First</option>
              <option value="date_desc">Latest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="seats_desc">Most Seats Available</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category quick chips */}
      {categories.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCategory('');
              syncUrlAndFetch({ category: '', page: 1 });
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              category === ''
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                const nextCat = category === cat ? '' : cat;
                setCategory(nextCat);
                syncUrlAndFetch({ category: nextCat, page: 1 });
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category.toLowerCase() === cat.toLowerCase()
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Search & Filter Panel */}
      <form
        onSubmit={handleSearchSubmit}
        className={`mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5 ${
          showFiltersMobile ? 'block' : 'hidden lg:block'
        }`}
      >
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2">
            <label htmlFor="filter-q" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Search
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="filter-q"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Event name, code, or keyword..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-venue" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Town Hall"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="filter-from" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              From Date
            </label>
            <input
              id="filter-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="filter-to" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              To Date
            </label>
            <input
              id="filter-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-min-price"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Min ₹
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
            <div>
              <label
                htmlFor="filter-max-price"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Max ₹
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="5000"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
          <p className="text-xs text-slate-500">
            {loading ? 'Searching catalog...' : `Showing ${events.length} of ${total} upcoming events`}
          </p>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
            >
              <Filter className="h-3.5 w-3.5" />
              Apply Filters
            </button>
          </div>
        </div>
      </form>

      {/* Error */}
      {error && (
        <div role="alert" className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <EventCardSkeleton key={i} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Calendar className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">No matching events found</h2>
          <p className="mt-2 max-w-md text-sm text-slate-500">
            No upcoming events matched your current search or filter criteria. Try clearing a few filters to explore the
            full schedule.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              <RotateCcw className="h-4 w-4" />
              Reset all filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  const prev = Math.max(1, page - 1);
                  setPage(prev);
                  syncUrlAndFetch({ page: prev });
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="px-3 text-sm font-medium text-slate-600">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => {
                  const next = Math.min(totalPages, page + 1);
                  setPage(next);
                  syncUrlAndFetch({ page: next });
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
