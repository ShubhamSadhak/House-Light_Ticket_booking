import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, MapPin, RefreshCw, Ticket } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '../api/client.ts';
import { bookingsApi } from '../api/endpoints.ts';
import { CategoryTag, StatusTag } from '../components/ui/Badge.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { EmptyState, ListItemSkeleton } from '../components/ui/Skeleton.tsx';
import { useToast } from '../context/ToastContext.tsx';
import {
  CATEGORY_CONFIG,
  formatEventDateTime,
  formatINR,
  formatShortDate,
} from '../lib/formatters.ts';
import type { BookingItem } from '../types/index.ts';

type BookingTab = 'UPCOMING' | 'PAST' | 'CANCELLED';

export function MyBookingsPage() {
  const [tab, setTab] = useState<BookingTab>('UPCOMING');
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const queryClient = useQueryClient();
  const { showToast } = useToast();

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
    data: bookings = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: () => bookingsApi.listMine(),
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => bookingsApi.cancel(bookingId),
    onSuccess: (updated) => {
      setCancelTarget(null);
      showToast(
        `Cancelled ${updated.tickets} ${updated.tickets === 1 ? 'ticket' : 'tickets'} for ${updated.event.name}.`,
        'success',
      );
      void queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['events', 'search'] });
      void queryClient.invalidateQueries({ queryKey: ['event', updated.eventId] });
    },
    onError: (err) => {
      const apiErr = extractApiError(err);
      setCancelTarget(null);
      showToast(apiErr.message, 'error');
      void refetch();
    },
  });

  const grouped = useMemo(() => {
    const upcoming: BookingItem[] = [];
    const past: BookingItem[] = [];
    const cancelled: BookingItem[] = [];

    for (const b of bookings) {
      if (b.status === 'CANCELLED') {
        cancelled.push(b);
      } else if (Date.parse(b.event.startsAt) <= nowMs) {
        past.push(b);
      } else {
        upcoming.push(b);
      }
    }
    return { upcoming, past, cancelled };
  }, [bookings, nowMs]);

  const activeList =
    tab === 'UPCOMING'
      ? grouped.upcoming
      : tab === 'PAST'
        ? grouped.past
        : grouped.cancelled;

  const tabs: Array<{ id: BookingTab; label: string; count: number }> = [
    { id: 'UPCOMING', label: 'Upcoming', count: grouped.upcoming.length },
    { id: 'PAST', label: 'Past', count: grouped.past.length },
    { id: 'CANCELLED', label: 'Cancelled', count: grouped.cancelled.length },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text)]">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Track your upcoming passes, past shows, and cancelled reservations.
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Booking categories"
        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 mb-6"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] ${
                active
                  ? 'bg-[var(--surface-2)] text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <span>{t.label}</span>
              <span className="ml-1.5 font-mono-num text-xs text-[var(--text-muted)]">
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {isError ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/40 bg-[var(--surface)] p-5 flex items-center justify-between gap-4"
        >
          <p className="text-sm text-[var(--danger)]">{extractApiError(error).message}</p>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <ListItemSkeleton key={i} />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
          title="No bookings yet"
          description="Explore upcoming concerts, conferences, sports, and theatre events to reserve your seats."
          action={
            <Link to="/events">
              <Button>Browse events</Button>
            </Link>
          }
        />
      ) : activeList.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
          title={`No ${tab.toLowerCase()} bookings`}
          description={
            tab === 'UPCOMING'
              ? 'You have no upcoming confirmed tickets right now.'
              : tab === 'PAST'
                ? 'Past events you attended will appear here.'
                : 'Any bookings you cancel will show up here for your records.'
          }
          action={
            tab === 'UPCOMING' ? (
              <Link to="/events">
                <Button variant="secondary">Browse events</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3.5">
          {activeList.map((booking) => {
            const isPast = Date.parse(booking.event.startsAt) <= nowMs;
            const canCancel = booking.status === 'CONFIRMED' && !isPast;
            const isCancelled = booking.status === 'CANCELLED';
            const catCfg = CATEGORY_CONFIG[booking.event.category];

            return (
              <article
                key={booking.id}
                style={{
                  borderTopColor: isCancelled ? 'var(--border)' : catCfg.accentVar,
                  boxShadow: 'var(--shadow-card)',
                }}
                className={`rounded-xl border border-[var(--border)] border-t-2 bg-[var(--surface)] p-4 sm:p-5 transition-opacity ${
                  isCancelled ? 'opacity-75' : ''
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusTag status={booking.status} isPast={isPast} />
                      <CategoryTag category={booking.event.category} />
                      <span className="text-xs text-[var(--text-muted)]">
                        Booked {formatShortDate(booking.bookedAt)}
                      </span>
                    </div>

                    <h2 className="text-lg font-semibold text-[var(--text)]">
                      <Link
                        to={`/events/${booking.event.id}`}
                        className="hover:text-[var(--primary)] transition-colors"
                      >
                        {booking.event.name}
                      </Link>
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />
                        <span>{formatEventDateTime(booking.event.startsAt)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />
                        <span>{booking.event.venue}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex sm:flex-row md:flex-col items-center md:items-end justify-between gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-[var(--border)] shrink-0">
                    <div className="md:text-right">
                      <p className="font-mono-num text-lg font-bold text-[var(--text)]">
                        {formatINR(booking.totalPriceCents)}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] font-mono-num">
                        {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} ·{' '}
                        {formatINR(booking.unitPriceCents)} each
                      </p>
                    </div>

                    {canCancel && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setCancelTarget(booking)}
                      >
                        Cancel booking
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => {
          if (!cancelMutation.isPending) setCancelTarget(null);
        }}
        title="Cancel booking?"
      >
        {cancelTarget && (
          <div className="space-y-5">
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              Cancel {cancelTarget.tickets}{' '}
              {cancelTarget.tickets === 1 ? 'ticket' : 'tickets'} for{' '}
              <span className="font-semibold text-[var(--text)]">{cancelTarget.event.name}</span>?
              Your seats will be released to other fans.
            </p>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5">
              <Button
                variant="secondary"
                onClick={() => setCancelTarget(null)}
                disabled={cancelMutation.isPending}
              >
                Keep booking
              </Button>
              <Button
                variant="danger"
                loading={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(cancelTarget.id)}
              >
                Confirm cancellation
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
