import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getErrorMessage } from '../api/client';
import { fetchEventById, updateEvent } from '../api/events';
import { EventForm } from '../components/EventForm';
import { useToast } from '../context/ToastContext';
import type { Event, EventPayload } from '../types';

export function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const data = await fetchEventById(id);
        if (active) setEvent(data);
      } catch (err) {
        if (active) setLoadError(getErrorMessage(err, 'Event not found'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleUpdate = async (payload: EventPayload) => {
    if (!id) return;
    try {
      setSubmitting(true);
      setSaveError('');
      const { availableSeats: _unused, ...updatePayload } = payload;
      void _unused;
      const updated = await updateEvent(id, updatePayload);
      showToast(`Updated event "${updated.name}"`, 'success');
      navigate('/admin');
    } catch (err) {
      setSaveError(getErrorMessage(err, 'Unable to update event'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="h-96 rounded-3xl skeleton-shimmer" />
      </div>
    );
  }

  if (loadError || !event) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Event not found</h1>
        <p className="mt-2 text-sm text-slate-600">{loadError}</p>
        <Link to="/admin" className="mt-6 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white">
          Back to Admin Console
        </Link>
      </div>
    );
  }

  return (
    <EventForm
      mode="edit"
      initialEvent={event}
      submitting={submitting}
      serverError={saveError}
      onSubmit={handleUpdate}
    />
  );
}
