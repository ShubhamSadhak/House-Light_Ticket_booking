import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../../db/database.ts';
import {
  BookingAlreadyCancelledError,
  BookingNotFoundError,
  EventAlreadyStartedError,
  EventNotFoundError,
  InsufficientSeatsError,
  NotBookingOwnerError,
} from '../../domain/errors.ts';
import type { BookingDTO, BookingStatus, EventCategory } from '../../domain/types.ts';
import type { Clock } from '../../shared/clock.ts';

interface EventRow {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  price_cents: number;
  seats_available: number;
  deleted_at: string | null;
}

interface BookingJoinRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  unit_price_cents: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_starts_at: string;
}

function mapBookingJoinRow(row: BookingJoinRow): BookingDTO {
  return {
    id: row.id,
    eventId: row.event_id,
    userId: row.user_id,
    tickets: row.tickets,
    unitPriceCents: row.unit_price_cents,
    totalPriceCents: row.total_price_cents,
    status: row.status,
    bookedAt: row.booked_at,
    cancelledAt: row.cancelled_at,
    event: {
      id: row.event_id,
      code: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      category: row.event_category,
      startsAt: row.event_starts_at,
    },
  };
}

export class BookingService {
  private readonly db: DatabaseSync;
  private readonly clock: Clock;

  constructor(db: DatabaseSync, clock: Clock) {
    this.db = db;
    this.clock = clock;
  }

  book(userId: string, eventId: string, tickets: number): BookingDTO {
    const nowIso = this.clock.now().toISOString();

    return runInTransaction(this.db, () => {
      const updatedEvent = this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available - ?, updated_at = ?
           WHERE id = ?
             AND deleted_at IS NULL
             AND starts_at > ?
             AND seats_available >= ?
           RETURNING *`,
        )
        .get(tickets, nowIso, eventId, nowIso, tickets) as unknown as EventRow | undefined;

      if (!updatedEvent) {
        const current = this.db
          .prepare('SELECT id, starts_at, seats_available, deleted_at FROM events WHERE id = ?')
          .get(eventId) as
          | { id: string; starts_at: string; seats_available: number; deleted_at: string | null }
          | undefined;

        if (!current || current.deleted_at !== null) {
          throw new EventNotFoundError();
        }
        if (current.starts_at <= nowIso) {
          throw new EventAlreadyStartedError();
        }
        throw new InsufficientSeatsError(current.seats_available);
      }

      const bookingId = crypto.randomUUID();
      const unitPriceCents = updatedEvent.price_cents;
      const totalPriceCents = unitPriceCents * tickets;

      this.db
        .prepare(
          `INSERT INTO bookings (
            id, user_id, event_id, tickets, unit_price_cents, total_price_cents, status, booked_at, cancelled_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'CONFIRMED', ?, NULL)`,
        )
        .run(bookingId, userId, eventId, tickets, unitPriceCents, totalPriceCents, nowIso);

      return {
        id: bookingId,
        eventId,
        userId,
        tickets,
        unitPriceCents,
        totalPriceCents,
        status: 'CONFIRMED',
        bookedAt: nowIso,
        cancelledAt: null,
        event: {
          id: updatedEvent.id,
          code: updatedEvent.code,
          name: updatedEvent.name,
          venue: updatedEvent.venue,
          category: updatedEvent.category,
          startsAt: updatedEvent.starts_at,
        },
      };
    });
  }

  getMyBookings(userId: string): BookingDTO[] {
    const rows = this.db
      .prepare(
        `SELECT b.*,
                e.code AS event_code,
                e.name AS event_name,
                e.venue AS event_venue,
                e.category AS event_category,
                e.starts_at AS event_starts_at
         FROM bookings b
         JOIN events e ON b.event_id = e.id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`,
      )
      .all(userId) as unknown as BookingJoinRow[];

    return rows.map(mapBookingJoinRow);
  }

  cancel(userId: string, bookingId: string): BookingDTO {
    const nowIso = this.clock.now().toISOString();

    return runInTransaction(this.db, () => {
      const row = this.db
        .prepare(
          `SELECT b.*,
                  e.code AS event_code,
                  e.name AS event_name,
                  e.venue AS event_venue,
                  e.category AS event_category,
                  e.starts_at AS event_starts_at
           FROM bookings b
           JOIN events e ON b.event_id = e.id
           WHERE b.id = ?`,
        )
        .get(bookingId) as unknown as BookingJoinRow | undefined;

      if (!row) {
        throw new BookingNotFoundError();
      }
      if (row.user_id !== userId) {
        throw new NotBookingOwnerError();
      }
      if (row.status !== 'CONFIRMED') {
        throw new BookingAlreadyCancelledError();
      }
      if (row.event_starts_at <= nowIso) {
        throw new EventAlreadyStartedError('This event has already started and can no longer be cancelled.');
      }

      const updateBookingRes = this.db
        .prepare(
          `UPDATE bookings
           SET status = 'CANCELLED', cancelled_at = ?
           WHERE id = ? AND user_id = ? AND status = 'CONFIRMED'`,
        )
        .run(nowIso, bookingId, userId);

      if (updateBookingRes.changes !== 1) {
        throw new BookingAlreadyCancelledError();
      }

      this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available + ?, updated_at = ?
           WHERE id = ?`,
        )
        .run(row.tickets, nowIso, row.event_id);

      return {
        ...mapBookingJoinRow(row),
        status: 'CANCELLED',
        cancelledAt: nowIso,
      };
    });
  }
}
