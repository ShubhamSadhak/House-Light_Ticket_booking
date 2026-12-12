import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calendar, CheckCircle2, Edit3, MapPin, PlusCircle, Ticket } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractApiError } from '../api/client.ts';
import { eventsApi } from '../api/endpoints.ts';
import { AvailabilityTag, CategoryTag } from '../components/ui/Badge.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { QuantityStepper } from '../components/ui/QuantityStepper.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import {
  CATEGORY_CONFIG,
  formatEventDateTime,
  formatINR,
  getEventAvailability,
} from '../lib/formatters.ts';
import type { BookingItem } from '../types/index.ts';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [tickets, setTickets] = useState(1);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  const [addSeatsOpen, setAddSeatsOpen] = useState(false);
  const [seatsToAdd, setSeatsToAdd] = useState('25');
  const [addSeatsError, setAddSeatsError] = useState<string | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 60_000);
    const onFocus = () => setNowMs(Date.now());
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const {
    data: event,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id!),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (event) {
      setTickets((prev) => Math.max(1, Math.min(prev, Math.max(1, event.seatsAvailable))));
    }
  }, [event]);

  const bookMutation = useMutation({
    mutationFn: ({ eventId, count }: { eventId: string; count: number }) =>
      eventsApi.book(eventId, count),
    onSuccess: (booking) => {
      setConfirmedBooking(booking);
      setInlineError(null);
      showToast(
        `You're in! ${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'} booked for ${booking.event.name}.`,
        'success',
      );
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['event', id] });
      void queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] });
    },
    onError: (err) => {
      const apiErr = extractApiError(err);
      if (apiErr.code === 'INSUFFICIENT_SEATS') {
        const remaining = apiErr.availableSeats ?? 0;
        if (remaining > 0) {
          setTickets((prev) => Math.min(prev, remaining));
          setInlineError(`Only ${remaining} ${remaining === 1 ? 'seat is' : 'seats are'} left — we've updated the maximum for you.`);
        } else {
          setInlineError('This event just sold out.');
        }
        void refetch();
        return;
      }
      setInlineError(apiErr.message);
      void refetch();
    },
  });

  const addSeatsMutation = useMutation({
    mutationFn: ({ eventId, seats }: { eventId: string; seats: number }) =>
      eventsApi.addSeats(eventId, seats),
    onSuccess: (updated) => {
      showToast(`Added seats. ${updated.seatsAvailable} seats now available.`, 'success');
      setAddSeatsOpen(false);
      setAddSeatsError(null);
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['events', 'admin'] });
      void queryClient.invalidateQueries({ queryKey: ['event', id] });
    },
    onError: (err) => {
      setAddSeatsError(extractApiError(err).message);
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-10 animate-pulse space-y-6">
        <div className="h-5 w-32 rounded bg-[var(--surface-2)]" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <div className="h-10 w-3/4 rounded bg-[var(--surface-2)]" />
            <div className="h-24 rounded-xl bg-[var(--surface)]" />
          </div>
          <div className="h-64 rounded-xl bg-[var(--surface)]" />
        </div>
      </div>
    );
  }

  if (isError || !event) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-12">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 max-w-lg mx-auto text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">Event not found</h1>
          <p className="text-sm text-[var(--text-muted)]">
            {isError ? extractApiError(error).message : 'This event is no longer available.'}
          </p>
          <Link to="/events">
            <Button variant="secondary">Back to upcoming events</Button>
          </Link>
        </div>
      </div>
    );
  }

  const availability = getEventAvailability(event.seatsAvailable, event.startsAt, nowMs);
  const categoryCfg = CATEGORY_CONFIG[event.category];
  const totalCents = event.priceCents * tickets;

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8 pb-28 lg:pb-12">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)] mb-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to upcoming events</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Details Column */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          <div
            style={{ borderTopColor: categoryCfg.accentVar, boxShadow: 'var(--shadow-card)' }}
            className="rounded-xl border border-[var(--border)] border-t-2 bg-[var(--surface)] p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <CategoryTag category={event.category} />
              <span className="font-mono-num text-xs text-[var(--text-muted)]">{event.code}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text)] leading-tight [text-wrap:balance]">
              {event.name}
            </h1>

            {user?.role === 'ADMIN' && (
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <Link to={`/admin/events/${event.id}/edit`}>
                  <Button variant="secondary" size="sm">
                    <Edit3 className="h-4 w-4" aria-hidden="true" />
                    <span>Edit event</span>
                  </Button>
                </Link>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSeatsToAdd('25');
                    setAddSeatsError(null);
                    setAddSeatsOpen(true);
                  }}
                >
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Add seats</span>
                </Button>
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-[var(--primary)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-medium text-[var(--text-muted)]">Date and local time</p>
                  <p className="mt-0.5 text-sm font-medium text-[var(--text)]">
                    {formatEventDateTime(event.startsAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-[var(--primary)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-medium text-[var(--text-muted)]">Venue</p>
                  <p className="mt-0.5 text-sm font-medium text-[var(--text)]">{event.venue}</p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-[var(--border)] space-y-2">
              <h2 className="text-base font-semibold text-[var(--text)]">Seating & booking notes</h2>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {availability.state === 'STARTED'
                  ? 'This event has already started, so ticket sales and cancellations are closed.'
                  : availability.state === 'SOLD_OUT'
                    ? 'All seats for this event are currently booked. Check back later in case seats are released by cancellations or added by the organiser.'
                    : `General admission inventory currently has ${event.seatsAvailable} ${event.seatsAvailable === 1 ? 'seat' : 'seats'} remaining. Ticket price is locked at ${formatINR(event.priceCents)} per seat upon confirmation.`}
              </p>
            </div>
          </div>
        </div>

        {/* Right Sticky Desktop Booking Panel */}
        <aside className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-24">
          <div
            style={{ boxShadow: 'var(--shadow-card)' }}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5"
          >
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Ticket price</p>
                <p className="font-mono-num text-2xl font-bold text-[var(--text)]">
                  {formatINR(event.priceCents)}
                </p>
              </div>
              <AvailabilityTag
                seatsAvailable={event.seatsAvailable}
                startsAt={event.startsAt}
                nowMs={nowMs}
              />
            </div>

            {confirmedBooking ? (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 p-4">
                  <CheckCircle2 className="h-5 w-5 text-[var(--success)] shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-semibold text-[var(--text)]">
                      You're in! {confirmedBooking.tickets}{' '}
                      {confirmedBooking.tickets === 1 ? 'ticket' : 'tickets'} booked.
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)] font-mono-num">
                      Paid {formatINR(confirmedBooking.totalPriceCents)}
                    </p>
                  </div>
                </div>
                <Link to="/bookings" className="block">
                  <Button fullWidth>View my bookings</Button>
                </Link>
              </div>
            ) : (
              <>
                {availability.canBook && (
                  <>
                    <QuantityStepper
                      value={tickets}
                      min={1}
                      max={event.seatsAvailable}
                      onChange={(next) => {
                        setTickets(next);
                        setInlineError(null);
                      }}
                      disabled={bookMutation.isPending}
                    />

                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 flex items-center justify-between text-sm">
                      <span className="text-[var(--text-muted)] font-mono-num">
                        {formatINR(event.priceCents)} × {tickets}
                      </span>
                      <span className="font-mono-num text-lg font-bold text-[var(--text)]">
                        {formatINR(totalCents)}
                      </span>
                    </div>
                  </>
                )}

                {inlineError && (
                  <p role="alert" className="text-xs font-medium text-[var(--danger)]">
                    {inlineError}
                  </p>
                )}

                <Button
                  fullWidth
                  size="lg"
                  disabled={!availability.canBook}
                  loading={bookMutation.isPending}
                  onClick={() => bookMutation.mutate({ eventId: event.id, count: tickets })}
                >
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {availability.canBook
                      ? `Confirm booking · ${formatINR(totalCents)}`
                      : availability.buttonLabel}
                  </span>
                </Button>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Bar (<= 15% viewport height) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm px-4 py-3">
        <div className="flex items-center justify-between gap-3 max-w-[1280px] mx-auto">
          <div className="min-w-0">
            <p className="font-mono-num text-base font-bold text-[var(--text)]">
              {availability.canBook ? formatINR(totalCents) : formatINR(event.priceCents)}
            </p>
            <AvailabilityTag
              seatsAvailable={event.seatsAvailable}
              startsAt={event.startsAt}
              nowMs={nowMs}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {availability.canBook && (
              <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)]">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  disabled={tickets <= 1 || bookMutation.isPending}
                  onClick={() => setTickets((t) => Math.max(1, t - 1))}
                  className="min-h-[40px] min-w-[36px] text-sm font-bold text-[var(--text)] disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-8 text-center font-mono-num text-sm font-semibold">
                  {tickets}
                </span>
                <button
                  type="button"
                  aria-label="Increase tickets"
                  disabled={tickets >= event.seatsAvailable || bookMutation.isPending}
                  onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))}
                  className="min-h-[40px] min-w-[36px] text-sm font-bold text-[var(--text)] disabled:opacity-40"
                >
                  +
                </button>
              </div>
            )}

            <Button
              size="sm"
              disabled={!availability.canBook}
              loading={bookMutation.isPending}
              onClick={() => bookMutation.mutate({ eventId: event.id, count: tickets })}
            >
              {availability.canBook ? `Book ${tickets}` : availability.buttonLabel}
            </Button>
          </div>
        </div>
      </div>

      {/* Admin Add Seats Modal */}
      <Modal
        open={addSeatsOpen}
        onClose={() => setAddSeatsOpen(false)}
        title="Add seats"
        description={`Increase seat capacity for ${event.name}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = Number(seatsToAdd);
            if (!Number.isInteger(parsed) || parsed < 1) {
              setAddSeatsError('Enter a whole number of at least 1 seat.');
              return;
            }
            addSeatsMutation.mutate({ eventId: event.id, seats: parsed });
          }}
          className="space-y-4"
        >
          <Input
            label="Seats to add"
            type="number"
            min={1}
            step={1}
            value={seatsToAdd}
            error={addSeatsError ?? undefined}
            onChange={(e) => {
              setSeatsToAdd(e.target.value);
              setAddSeatsError(null);
            }}
          />
          <div className="flex justify-end gap-2.5">
            <Button
              variant="secondary"
              onClick={() => setAddSeatsOpen(false)}
              disabled={addSeatsMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={addSeatsMutation.isPending}>
              Add seats
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
