import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Ticket } from 'lucide-react';
import type { Event } from '../types';
import { formatCurrency, formatEventDate, formatEventTime, getCategoryTheme } from '../utils/format';
import { EventArtwork } from './EventArtwork';

interface EventCardProps {
  event: Event;
}

export function EventCard({ event }: EventCardProps) {
  const theme = getCategoryTheme(event.category);
  const soldOut = event.availableSeats <= 0;
  const lowSeats = !soldOut && event.availableSeats <= 10;
  const capacity = event.totalSeats && event.totalSeats >= event.availableSeats ? event.totalSeats : null;
  const remainingPct = capacity ? Math.max(4, Math.min(100, Math.round((event.availableSeats / capacity) * 100))) : null;

  return (
    <Link
      to={`/events/${event.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <EventArtwork
          name={event.name}
          category={event.category}
          code={event.code}
          imageUrl={event.imageUrl}
          className="h-full w-full"
        />
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          {soldOut ? (
            <span className="rounded-full bg-slate-950/85 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
              Sold Out
            </span>
          ) : lowSeats ? (
            <span className="rounded-full bg-rose-600/90 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
              Only {event.availableSeats} left
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${theme.badgeBg} ${theme.badgeText}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs font-medium text-slate-400">{event.code}</span>
        </div>

        <h3 className="mt-3 line-clamp-1 text-lg font-bold tracking-tight text-slate-900 transition-colors group-hover:text-brand-600">
          {event.name}
        </h3>

        {event.description && (
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">{event.description}</p>
        )}

        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-brand-500" />
            <span className="truncate">
              {formatEventDate(event.eventDate)} · {formatEventTime(event.eventDate)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.venue}</span>
          </div>
        </div>

        <div className="mt-auto pt-5">
          {remainingPct !== null && (
            <div className="mb-3">
              <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Ticket className="h-3.5 w-3.5" />
                  {soldOut ? 'No seats left' : `${event.availableSeats} seats available`}
                </span>
                <span className="font-mono">{remainingPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    soldOut ? 'bg-slate-300' : lowSeats ? 'bg-rose-500' : 'bg-brand-500'
                  }`}
                  style={{ width: `${soldOut ? 0 : remainingPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-3.5">
            <div>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">From</span>
              <span className="text-lg font-extrabold text-slate-900">{formatCurrency(event.price)}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition group-hover:bg-brand-600">
              {soldOut ? 'View Event' : 'Book Seats'}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
