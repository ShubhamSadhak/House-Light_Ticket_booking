import { MapPin } from 'lucide-react';
import React from 'react';
import { Link } from 'react-router-dom';
import {
  CATEGORY_CONFIG,
  formatINR,
  getEventAvailability,
  getTicketStubParts,
} from '../../lib/formatters.ts';
import type { EventItem } from '../../types/index.ts';
import { AvailabilityTag, CategoryTag } from '../ui/Badge.tsx';
import { Button } from '../ui/Button.tsx';

interface EventCardProps {
  event: EventItem;
  nowMs: number;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, nowMs, onBookClick }: EventCardProps) {
  const stub = getTicketStubParts(event.startsAt);
  const availability = getEventAvailability(event.seatsAvailable, event.startsAt, nowMs);
  const categoryCfg = CATEGORY_CONFIG[event.category];

  return (
    <article
      style={{
        boxShadow: 'var(--shadow-card)',
        borderTopColor: categoryCfg.accentVar,
      }}
      className="flex flex-col justify-between rounded-xl border border-[var(--border)] border-t-2 bg-[var(--surface)] p-4 sm:p-5 transition-transform duration-150 ease-out hover:-translate-y-0.5"
    >
      <div>
        <div className="flex items-start gap-4">
          {/* Tear-off Ticket Stub Date Block */}
          <div
            aria-hidden="true"
            className="w-[68px] shrink-0 rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface-2)] px-2 py-2.5 text-center flex flex-col items-center justify-center"
          >
            <span className="text-[11px] font-semibold tracking-wider text-[var(--primary)]">
              {stub.month}
            </span>
            <span className="font-mono-num text-2xl font-bold leading-tight text-[var(--text)]">
              {stub.day}
            </span>
            <span className="text-[11px] font-medium text-[var(--text-muted)] mt-0.5 whitespace-nowrap">
              {stub.time}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <CategoryTag category={event.category} />
              <span className="font-mono-num text-[11px] text-[var(--text-muted)] truncate">
                {event.code}
              </span>
            </div>

            <h2 className="text-lg font-semibold leading-snug text-[var(--text)] line-clamp-2">
              <Link
                to={`/events/${event.id}`}
                className="hover:text-[var(--primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-xs"
              >
                {event.name}
              </Link>
            </h2>

            <p className="mt-1.5 flex items-start gap-1.5 text-sm text-[var(--text-muted)]">
              <MapPin className="h-4 w-4 shrink-0 mt-0.5 opacity-75" aria-hidden="true" />
              <span className="line-clamp-1">{event.venue}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3.5 border-t border-[var(--border)] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono-num text-lg font-semibold text-[var(--text)]">
            {formatINR(event.priceCents)}
          </p>
          <AvailabilityTag
            seatsAvailable={event.seatsAvailable}
            startsAt={event.startsAt}
            nowMs={nowMs}
          />
        </div>

        <Button
          size="sm"
          variant={availability.canBook ? 'primary' : 'secondary'}
          disabled={!availability.canBook}
          title={!availability.canBook ? availability.buttonLabel : undefined}
          onClick={() => onBookClick(event)}
        >
          {availability.buttonLabel}
        </Button>
      </div>
    </article>
  );
}
