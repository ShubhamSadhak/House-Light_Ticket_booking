import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { extractApiError } from '../api/client.ts';
import { eventsApi, type EventPayload } from '../api/endpoints.ts';
import { Button } from '../components/ui/Button.tsx';
import { Input, Select } from '../components/ui/Input.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { toLocalDateTimeInputValue } from '../lib/formatters.ts';
import { eventFormSchema, type EventFormValues } from '../lib/validators.ts';

export function AdminEventFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [formBannerError, setFormBannerError] = useState<string | null>(null);

  const {
    data: existingEvent,
    isLoading: isLoadingEvent,
    isError: isLoadError,
  } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id!),
    enabled: isEdit,
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      code: '',
      name: '',
      venue: '',
      category: 'CONCERT',
      date: '',
      time: '19:00',
      priceRupees: '',
      seatsAvailable: '100',
    },
  });

  useEffect(() => {
    if (existingEvent) {
      const localDt = toLocalDateTimeInputValue(existingEvent.startsAt);
      reset({
        code: existingEvent.code,
        name: existingEvent.name,
        venue: existingEvent.venue,
        category: existingEvent.category,
        date: localDt.date,
        time: localDt.time,
        priceRupees: String(existingEvent.priceCents / 100),
        seatsAvailable: String(existingEvent.seatsAvailable),
      });
    }
  }, [existingEvent, reset]);

  const mutation = useMutation({
    mutationFn: (payload: EventPayload) =>
      isEdit ? eventsApi.update(id!, payload) : eventsApi.create(payload),
    onSuccess: (saved) => {
      showToast(isEdit ? 'Event updated.' : 'Event created.', 'success');
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['events', 'admin'] });
      void queryClient.invalidateQueries({ queryKey: ['event', saved.id] });
      navigate(`/admin/events?highlight=${saved.id}`, { replace: true });
    },
    onError: (err) => {
      const apiErr = extractApiError(err);
      if (apiErr.code === 'DUPLICATE_EVENT_CODE') {
        setError('code', {
          type: 'server',
          message: 'This code is already used by another event.',
        });
        return;
      }
      if (apiErr.code === 'VALIDATION_ERROR' && apiErr.details) {
        let mappedAny = false;
        for (const d of apiErr.details) {
          if (d.field === 'code' || d.field === 'name' || d.field === 'venue' || d.field === 'category' || d.field === 'seatsAvailable') {
            setError(d.field, { type: 'server', message: d.issue });
            mappedAny = true;
          } else if (d.field === 'startsAt') {
            setError('date', { type: 'server', message: d.issue });
            mappedAny = true;
          } else if (d.field === 'priceCents') {
            setError('priceRupees', { type: 'server', message: d.issue });
            mappedAny = true;
          }
        }
        if (mappedAny) return;
      }
      if (apiErr.status === 404) {
        showToast('This event was deleted and can no longer be edited.', 'error');
        navigate('/admin/events', { replace: true });
        return;
      }
      setFormBannerError(apiErr.message);
    },
  });

  const onSubmit = (values: EventFormValues) => {
    setFormBannerError(null);
    const localDateTime = new Date(`${values.date}T${values.time}`);
    if (Number.isNaN(localDateTime.getTime())) {
      setError('date', { type: 'manual', message: 'Enter a valid date and time' });
      return;
    }
    if (!isEdit && localDateTime.getTime() <= Date.now()) {
      setError('date', { type: 'manual', message: 'Event start date must be in the future' });
      return;
    }

    const priceCents = Math.round(Number(values.priceRupees) * 100);
    mutation.mutate({
      code: values.code.toUpperCase(),
      name: values.name,
      venue: values.venue,
      category: values.category,
      startsAt: localDateTime.toISOString(),
      priceCents,
      seatsAvailable: Number(values.seatsAvailable),
    });
  };

  if (isEdit && isLoadingEvent) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 animate-pulse space-y-4">
        <div className="h-8 w-48 rounded bg-[var(--surface-2)]" />
        <div className="h-80 rounded-xl bg-[var(--surface)]" />
      </div>
    );
  }

  if (isEdit && isLoadError) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Event not found</h1>
        <Link to="/admin/events">
          <Button variant="secondary">Back to Manage Events</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
      <Link
        to="/admin/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)] mb-6"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Manage Events</span>
      </Link>

      <div
        style={{ boxShadow: 'var(--shadow-card)' }}
        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
      >
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)] mb-1">
          {isEdit ? 'Edit event' : 'New event'}
        </h1>
        <p className="text-sm text-[var(--text-muted)] mb-6">
          {isEdit
            ? 'Update schedule, venue, pricing, or remaining seats.'
            : 'Publish an upcoming event with a unique event code.'}
        </p>

        {formBannerError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-3 text-sm text-[var(--danger)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{formBannerError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Event code"
              placeholder="ROCK-2027-01"
              helperText="3–20 characters: A–Z, 0–9, hyphen"
              error={errors.code?.message}
              {...register('code', {
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  setValue('code', e.target.value.toUpperCase());
                },
              })}
            />

            <Select
              label="Category"
              error={errors.category?.message}
              options={[
                { value: 'CONCERT', label: 'Concert' },
                { value: 'CONFERENCE', label: 'Conference' },
                { value: 'SPORTS', label: 'Sports' },
                { value: 'THEATRE', label: 'Theatre' },
              ]}
              {...register('category')}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Event name"
              placeholder="Rock Night: Neon Echoes Tour"
              error={errors.name?.message}
              {...register('name')}
            />

            <Input
              label="Venue"
              placeholder="Netaji Indoor Stadium, Kolkata"
              error={errors.venue?.message}
              {...register('venue')}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Date"
              type="date"
              error={errors.date?.message}
              {...register('date')}
            />

            <Input
              label="Start time"
              type="time"
              error={errors.time?.message}
              {...register('time')}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Ticket price"
              type="number"
              step="0.01"
              min="0"
              prefixNode="₹"
              placeholder="1499"
              error={errors.priceRupees?.message}
              {...register('priceRupees')}
            />

            <Input
              label="Seats available"
              type="number"
              min="0"
              step="1"
              placeholder="120"
              error={errors.seatsAvailable?.message}
              {...register('seatsAvailable')}
            />
          </div>

          <div className="pt-3 flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-[var(--border)]">
            <Link to="/admin/events">
              <Button variant="secondary" fullWidth>
                Cancel
              </Button>
            </Link>
            <Button type="submit" loading={mutation.isPending}>
              {isEdit ? 'Save changes' : 'Create event'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
