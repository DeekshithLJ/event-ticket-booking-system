import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/client';
import { createEvent } from '../api/events';
import { EventForm } from '../components/EventForm';
import { useToast } from '../context/ToastContext';
import type { EventPayload } from '../types';

export function AddEventPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (payload: EventPayload) => {
    try {
      setSubmitting(true);
      setError('');
      const created = await createEvent(payload);
      showToast(`Created event "${created.name}" (${created.code})`, 'success');
      navigate('/admin');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to create event'));
    } finally {
      setSubmitting(false);
    }
  };

  return <EventForm mode="create" submitting={submitting} serverError={error} onSubmit={handleCreate} />;
}
