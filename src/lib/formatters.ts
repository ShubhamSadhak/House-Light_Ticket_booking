import type { EventCategory } from '../types/index.ts';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatINR(priceCents: number): string {
  const rupees = priceCents / 100;
  return inrFormatter.format(rupees);
}

export function formatEventDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getTicketStubParts(iso: string): {
  month: string;
  day: string;
  time: string;
  weekday: string;
} {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { month: '---', day: '--', time: '--:--', weekday: '---' };
  }
  const month = new Intl.DateTimeFormat(undefined, { month: 'short' }).format(date).toUpperCase();
  const day = new Intl.DateTimeFormat(undefined, { day: '2-digit' }).format(date);
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date).toUpperCase();
  const time = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

  return { month, day, time, weekday };
}

export function toLocalDateTimeInputValue(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { date: '', time: '19:00' };
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

export const CATEGORY_CONFIG: Record<
  EventCategory,
  {
    label: string;
    accentVar: string;
    hexDark: string;
    description: string;
  }
> = {
  CONCERT: {
    label: 'Concert',
    accentVar: 'var(--cat-concert)',
    hexDark: '#A78BFA',
    description: 'Arena tours, acoustic sessions, and live ensembles',
  },
  CONFERENCE: {
    label: 'Conference',
    accentVar: 'var(--cat-conference)',
    hexDark: '#60A5FA',
    description: 'Engineering summits, design forums, and keynotes',
  },
  SPORTS: {
    label: 'Sports',
    accentVar: 'var(--cat-sports)',
    hexDark: '#34D399',
    description: 'Floodlight derbies, finals, and stadium fixtures',
  },
  THEATRE: {
    label: 'Theatre',
    accentVar: 'var(--cat-theatre)',
    hexDark: '#F472B6',
    description: 'Stage adaptations, contemporary plays, and galas',
  },
};

export type EventAvailabilityState = 'AVAILABLE' | 'LOW_STOCK' | 'SOLD_OUT' | 'STARTED';

export function getEventAvailability(
  seatsAvailable: number,
  startsAt: string,
  nowMs: number = Date.now(),
): {
  state: EventAvailabilityState;
  canBook: boolean;
  buttonLabel: string;
  seatsLabel: string;
} {
  const startsMs = Date.parse(startsAt);
  if (!Number.isNaN(startsMs) && startsMs <= nowMs) {
    return {
      state: 'STARTED',
      canBook: false,
      buttonLabel: 'Event started',
      seatsLabel: seatsAvailable === 0 ? 'Sold out' : `${seatsAvailable} left`,
    };
  }
  if (seatsAvailable <= 0) {
    return {
      state: 'SOLD_OUT',
      canBook: false,
      buttonLabel: 'Sold out',
      seatsLabel: 'Sold out',
    };
  }
  if (seatsAvailable <= 5) {
    return {
      state: 'LOW_STOCK',
      canBook: true,
      buttonLabel: 'Book tickets',
      seatsLabel: `Only ${seatsAvailable} ${seatsAvailable === 1 ? 'seat' : 'seats'} left`,
    };
  }
  return {
    state: 'AVAILABLE',
    canBook: true,
    buttonLabel: 'Book tickets',
    seatsLabel: `${seatsAvailable} left`,
  };
}
