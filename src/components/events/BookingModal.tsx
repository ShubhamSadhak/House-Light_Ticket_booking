import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, CheckCircle2, MapPin } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '../../api/client.ts';
import { eventsApi } from '../../api/endpoints.ts';
import { useToast } from '../../context/ToastContext.tsx';
import { formatEventDateTime, formatINR } from '../../lib/formatters.ts';
import type { BookingItem, EventItem } from '../../types/index.ts';
import { Button } from '../ui/Button.tsx';
import { Modal } from '../ui/Modal.tsx';
import { QuantityStepper } from '../ui/QuantityStepper.tsx';

interface BookingModalProps {
  event: EventItem | null;
  onClose: () => void;
  onEventUpdated?: (seatsLeft?: number) => void;
}

export function BookingModal({ event, onClose, onEventUpdated }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [maxSeats, setMaxSeats] = useState(1);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  useEffect(() => {
    if (event) {
      setTickets(1);
      setMaxSeats(Math.max(1, event.seatsAvailable));
      setInlineError(null);
      setConfirmedBooking(null);
    }
  }, [event]);

  const mutation = useMutation({
    mutationFn: ({ eventId, count }: { eventId: string; count: number }) =>
      eventsApi.book(eventId, count),
    onSuccess: (booking) => {
      setConfirmedBooking(booking);
      showToast(
        `You're in! ${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'} booked for ${booking.event.name}.`,
        'success',
      );
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['events', 'search'] });
      void queryClient.invalidateQueries({ queryKey: ['event', booking.eventId] });
      void queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] });
    },
    onError: (err) => {
      const apiErr = extractApiError(err);
      if (apiErr.code === 'INSUFFICIENT_SEATS') {
        const remaining = apiErr.availableSeats ?? 0;
        if (remaining > 0) {
          setMaxSeats(remaining);
          setTickets((prev) => Math.min(prev, remaining));
          setInlineError(`Only ${remaining} ${remaining === 1 ? 'seat is' : 'seats are'} left — we've updated the maximum for you.`);
        } else {
          setInlineError('This event just sold out.');
        }
        void queryClient.invalidateQueries({ queryKey: ['events'] });
        void queryClient.invalidateQueries({ queryKey: ['events', 'search'] });
        if (event) {
          void queryClient.invalidateQueries({ queryKey: ['event', event.id] });
        }
        onEventUpdated?.(remaining);
        return;
      }

      if (apiErr.code === 'EVENT_ALREADY_STARTED') {
        showToast('This event has already started and can no longer be booked.', 'error');
        void queryClient.invalidateQueries({ queryKey: ['events'] });
        void queryClient.invalidateQueries({ queryKey: ['events', 'search'] });
        if (event) {
          void queryClient.invalidateQueries({ queryKey: ['event', event.id] });
        }
        onClose();
        return;
      }

      if (apiErr.status === 404) {
        showToast('This event is no longer available.', 'error');
        void queryClient.invalidateQueries({ queryKey: ['events'] });
        void queryClient.invalidateQueries({ queryKey: ['events', 'search'] });
        onClose();
        return;
      }

      setInlineError(apiErr.message);
    },
  });

  if (!event) return null;

  const totalCents = event.priceCents * tickets;

  return (
    <Modal
      open={Boolean(event)}
      onClose={onClose}
      title={confirmedBooking ? 'Booking confirmed' : 'Book tickets'}
    >
      {confirmedBooking ? (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 p-4">
            <CheckCircle2 className="h-5 w-5 text-[var(--success)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[var(--text)]">
                You're in! {confirmedBooking.tickets}{' '}
                {confirmedBooking.tickets === 1 ? 'ticket' : 'tickets'} booked for{' '}
                {confirmedBooking.event.name}.
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Total charged: <span className="font-mono-num font-semibold text-[var(--text)]">{formatINR(confirmedBooking.totalPriceCents)}</span>
              </p>
            </div>
          </div>

          <div className="space-y-2 text-sm text-[var(--text-muted)]">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formatEventDateTime(confirmedBooking.event.startsAt)}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{confirmedBooking.event.venue}</span>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={onClose}>
              Keep browsing
            </Button>
            <Link to="/bookings" onClick={onClose} className="inline-flex">
              <Button fullWidth>View my bookings</Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 space-y-1.5">
            <p className="font-semibold text-[var(--text)]">{event.name}</p>
            <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{formatEventDateTime(event.startsAt)}</span>
            </p>
            <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{event.venue}</span>
            </p>
          </div>

          <QuantityStepper
            value={tickets}
            min={1}
            max={maxSeats}
            onChange={(next) => {
              setTickets(next);
              setInlineError(null);
            }}
            disabled={mutation.isPending}
          />

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 flex items-center justify-between text-sm">
            <span className="text-[var(--text-muted)] font-mono-num">
              {formatINR(event.priceCents)} × {tickets}
            </span>
            <span className="font-mono-num text-lg font-bold text-[var(--text)]">
              {formatINR(totalCents)}
            </span>
          </div>

          {inlineError && (
            <p role="alert" className="text-xs font-medium text-[var(--danger)]">
              {inlineError}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
            <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button
              loading={mutation.isPending}
              disabled={maxSeats <= 0}
              onClick={() => mutation.mutate({ eventId: event.id, count: tickets })}
            >
              Book {tickets} {tickets === 1 ? 'ticket' : 'tickets'} · {formatINR(totalCents)}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
