import { AlertTriangle, CheckCircle2, Clock, Info, XCircle } from 'lucide-react';
import React from 'react';
import { CATEGORY_CONFIG } from '../../lib/formatters.ts';
import type { BookingStatus, EventCategory } from '../../types/index.ts';

export function CategoryTag({ category }: { category: EventCategory }) {
  const cfg = CATEGORY_CONFIG[category];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text)] whitespace-nowrap shrink-0">
      <span
        className="inline-block h-2 w-2 rounded-xs shrink-0"
        style={{ backgroundColor: cfg.accentVar }}
        aria-hidden="true"
      />
      <span>{cfg.label}</span>
    </span>
  );
}

export function StatusTag({
  status,
  isPast = false,
}: {
  status: BookingStatus;
  isPast?: boolean;
}) {
  if (status === 'CANCELLED') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--danger)]/35 bg-[var(--danger)]/10 px-2 py-0.5 text-xs font-medium text-[var(--danger)] whitespace-nowrap shrink-0">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Cancelled</span>
      </span>
    );
  }
  if (isPast) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-xs font-medium text-[var(--text-muted)] whitespace-nowrap shrink-0">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Past</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--success)]/35 bg-[var(--success)]/10 px-2 py-0.5 text-xs font-medium text-[var(--success)] whitespace-nowrap shrink-0">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Confirmed</span>
    </span>
  );
}

export function AvailabilityTag({
  seatsAvailable,
  startsAt,
  nowMs = Date.now(),
}: {
  seatsAvailable: number;
  startsAt: string;
  nowMs?: number;
}) {
  const started = Date.parse(startsAt) <= nowMs;
  if (started) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] whitespace-nowrap">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Event started</span>
      </span>
    );
  }
  if (seatsAvailable <= 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--danger)] whitespace-nowrap">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Sold out</span>
      </span>
    );
  }
  if (seatsAvailable <= 5) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--warning)] whitespace-nowrap tabular-nums">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          Only {seatsAvailable} {seatsAvailable === 1 ? 'seat' : 'seats'} left
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] whitespace-nowrap tabular-nums">
      <Info className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
      <span>{seatsAvailable} left</span>
    </span>
  );
}
