import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Compass,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
  Ticket,
  TrendingUp,
} from 'lucide-react';
import { fetchEventCategories, fetchEvents } from '../api/events';
import { EventCard } from '../components/EventCard';
import { EventCardSkeleton } from '../components/LoadingSkeletons';
import { useAuth } from '../context/AuthContext';
import type { Event } from '../types';
import { getCategoryTheme } from '../utils/format';

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredEvents, setFeaturedEvents] = useState<Event[]>([]);
  const [popularEvents, setPopularEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const [upcoming, cats] = await Promise.all([
          fetchEvents({ sort: 'date_asc', limit: 6 }),
          fetchEventCategories(),
        ]);
        if (!active) return;
        setFeaturedEvents(upcoming.items.slice(0, 3));
        // Highlight upcoming events with highest prices/demand or remaining items as popular picks
        const popularPool = [...upcoming.items].sort((a, b) => Number(b.price) - Number(a.price));
        setPopularEvents(popularPool.slice(0, 3));
        setCategories(cats);
      } catch {
        if (active) setError('Unable to load live events right now.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/events?q=${encodeURIComponent(trimmed)}` : '/events');
  };

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[780px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-brand-600/35 via-violet-500/25 to-rose-500/20 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-indigo-200 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Real-time seat availability · Instant ticket confirmation
            </span>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Discover live moments,{' '}
              <span className="bg-gradient-to-r from-indigo-300 via-violet-200 to-rose-200 bg-clip-text text-transparent">
                book seats with confidence.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              From intimate indie concerts and tech conferences to weekend marathons and comedy nights — reserve your
              tickets with transactional seat protection and instant cancellations.
            </p>

            {/* Quick Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mx-auto mt-8 flex max-w-xl flex-col gap-2.5 rounded-2xl border border-white/15 bg-white/10 p-2 backdrop-blur-md sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events, venues, or categories..."
                  aria-label="Search upcoming events"
                  className="w-full rounded-xl bg-white/95 py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-500"
              >
                Find Events
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Primary CTAs */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/events"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-slate-100"
              >
                <Compass className="h-4 w-4 text-brand-600" />
                Explore All Events
              </Link>
              <Link
                to={isAuthenticated ? '/bookings' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <Ticket className="h-4 w-4" />
                {isAuthenticated ? 'View My Bookings' : 'Create Free Account'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Browse by Interest</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Event Categories
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 transition hover:text-brand-700"
          >
            View full catalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {loading ? (
            [1, 2, 3, 4, 5].map((i) => <div key={i} className="h-11 w-28 rounded-xl skeleton-shimmer" />)
          ) : categories.length > 0 ? (
            categories.map((category) => {
              const theme = getCategoryTheme(category);
              return (
                <Link
                  key={category}
                  to={`/events?category=${encodeURIComponent(category)}`}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 hover:shadow-sm ${theme.badgeBg} ${theme.badgeText}`}
                >
                  {category}
                  <ArrowRight className="h-3.5 w-3.5 opacity-70" />
                </Link>
              );
            })
          ) : (
            <p className="text-sm text-slate-500">Categories will appear as soon as upcoming events are published.</p>
          )}
        </div>
      </section>

      {/* Featured Upcoming Events */}
      <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Coming Up Next</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Featured Upcoming Events
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            See all events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
        )}

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? [1, 2, 3].map((i) => <EventCardSkeleton key={i} />)
            : featuredEvents.map((ev) => <EventCard key={ev.id} event={ev} />)}
        </div>
      </section>

      {/* Popular Events */}
      {!loading && popularEvents.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <TrendingUp className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-amber-700">Top Experiences</p>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Popular Picks</h2>
              </div>
            </div>
            <Link
              to="/events?sort=price_desc"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              Explore all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {popularEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        </section>
      )}

      {/* Platform Guarantees */}
      <section className="border-t border-slate-200/80 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F7] p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">Atomic Seat Locking</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Every ticket purchase executes inside an isolated database transaction, guaranteeing zero overselling
                even during simultaneous checkouts.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F7] p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <CalendarCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">Instant Confirmation</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Reserve 1 or more seats in seconds, inspect transparent itemized totals upfront, and track every ticket
                inside My Bookings.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F7] p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <RefreshCw className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">Flexible Cancellations</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Plans change before showtime? Cancel any upcoming booking with one click and seats are immediately
                restored to live inventory.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
