import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { EventArtwork } from './EventArtwork';
import type { Event, EventPayload } from '../types';
import { toLocalDateTimeInput } from '../utils/format';

const SUGGESTED_CATEGORIES = ['Music', 'Tech', 'Comedy', 'Sports', 'Festival', 'Arts'];

interface EventFormProps {
  mode: 'create' | 'edit';
  initialEvent?: Event;
  submitting: boolean;
  serverError: string;
  onSubmit: (payload: EventPayload) => Promise<void>;
}

export function EventForm({ mode, initialEvent, submitting, serverError, onSubmit }: EventFormProps) {
  const defaultFutureDate = () => {
    const d = new Date(Date.now() + 7 * 86400000);
    d.setMinutes(0, 0, 0);
    return toLocalDateTimeInput(d.toISOString());
  };

  const [code, setCode] = useState(initialEvent?.code ?? '');
  const [name, setName] = useState(initialEvent?.name ?? '');
  const [venue, setVenue] = useState(initialEvent?.venue ?? '');
  const [category, setCategory] = useState(initialEvent?.category ?? 'Music');
  const [eventDate, setEventDate] = useState(
    initialEvent ? toLocalDateTimeInput(initialEvent.eventDate) : defaultFutureDate(),
  );
  const [price, setPrice] = useState(initialEvent ? String(Number(initialEvent.price)) : '499');
  const [availableSeats, setAvailableSeats] = useState(
    initialEvent ? String(initialEvent.availableSeats) : '100',
  );
  const [description, setDescription] = useState(initialEvent?.description ?? '');
  const [imageUrl, setImageUrl] = useState(initialEvent?.imageUrl ?? '');
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    if (!code.trim() || !name.trim() || !venue.trim() || !category.trim()) {
      setValidationError('Code, name, venue, and category are all required.');
      return;
    }

    const parsedDate = new Date(eventDate);
    if (!eventDate || Number.isNaN(parsedDate.getTime())) {
      setValidationError('Please enter a valid event date and time.');
      return;
    }
    if (mode === 'create' && parsedDate.getTime() <= Date.now()) {
      setValidationError('New events must be scheduled for a future date and time.');
      return;
    }

    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setValidationError('Ticket price must be 0 or greater.');
      return;
    }

    const payload: EventPayload = {
      code: code.trim(),
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim(),
      eventDate: parsedDate.toISOString(),
      price: parsedPrice,
      description: description.trim() || null,
      imageUrl: imageUrl.trim() || null,
    };

    if (mode === 'create') {
      const parsedSeats = Number(availableSeats);
      if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
        setValidationError('Initial available seats must be a non-negative whole number.');
        return;
      }
      payload.availableSeats = parsedSeats;
    }

    await onSubmit(payload);
  };

  const displayError = validationError || serverError;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link
        to="/admin"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Console
      </Link>

      <div className="mt-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          {mode === 'create' ? 'Create New Event' : `Edit Event · ${initialEvent?.code}`}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {mode === 'create'
            ? 'Publish a new upcoming event to the live booking catalog.'
            : 'Update event metadata. Seat capacity is adjusted separately via Add Seats to protect concurrent bookings.'}
        </p>
      </div>

      {displayError && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {displayError}
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-card lg:col-span-2 sm:p-7"
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-code" className="block text-sm font-semibold text-slate-700">
                Event Code *
              </label>
              <input
                id="event-code"
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="EVT-201"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label htmlFor="event-date" className="block text-sm font-semibold text-slate-700">
                Date & Time *
              </label>
              <input
                id="event-date"
                type="datetime-local"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="event-name" className="block text-sm font-semibold text-slate-700">
              Event Title *
            </label>
            <input
              id="event-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Midnight Symphony Live"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-venue" className="block text-sm font-semibold text-slate-700">
                Venue *
              </label>
              <input
                id="event-venue"
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Riverside Arena"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label htmlFor="event-category" className="block text-sm font-semibold text-slate-700">
                Category *
              </label>
              <input
                id="event-category"
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Music"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SUGGESTED_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                      category === cat
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-price" className="block text-sm font-semibold text-slate-700">
                Ticket Price (INR) *
              </label>
              <input
                id="event-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label htmlFor="event-seats" className="block text-sm font-semibold text-slate-700">
                {mode === 'create' ? 'Initial Available Seats *' : 'Current Available Seats'}
              </label>
              <input
                id="event-seats"
                type="number"
                min={0}
                step={1}
                disabled={mode === 'edit'}
                value={availableSeats}
                onChange={(e) => setAvailableSeats(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="event-description" className="block text-sm font-semibold text-slate-700">
              Description
            </label>
            <textarea
              id="event-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the lineup, highlights, and what attendees can expect..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="event-image" className="block text-sm font-semibold text-slate-700">
              Cover Image URL (optional)
            </label>
            <input
              id="event-image"
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/banner.jpg (leave blank for curated artwork)"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <Link
              to="/admin"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {submitting ? 'Saving...' : mode === 'create' ? 'Publish Event' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* Live Card Preview */}
        <aside className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Live Banner Preview</p>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
            <div className="aspect-[16/10] w-full">
              <EventArtwork
                name={name || 'Event Title'}
                category={category || 'Event'}
                code={code || 'EVT-NEW'}
                imageUrl={imageUrl || null}
                className="h-full w-full"
              />
            </div>
            <div className="p-4">
              <p className="text-xs font-semibold text-brand-600">{category || 'Category'}</p>
              <p className="mt-1 font-bold text-slate-900">{name || 'Untitled Event'}</p>
              <p className="mt-0.5 text-xs text-slate-500">{venue || 'Venue TBD'}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
