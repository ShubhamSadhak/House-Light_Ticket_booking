import crypto from 'node:crypto';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { runInTransaction } from '../../db/database.ts';
import {
  DuplicateEventCodeError,
  EventNotFoundError,
  ValidationError,
} from '../../domain/errors.ts';
import type { AdminEventDTO, EventCategory, EventDTO } from '../../domain/types.ts';
import type { Clock } from '../../shared/clock.ts';
import type { CreateEventInput, SearchEventsInput, UpdateEventInput } from './events.schemas.ts';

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
  created_at: string;
  updated_at: string;
}

interface AdminEventRow extends EventRow {
  confirmed_bookings_count: number;
}

function mapEventRow(row: EventRow): EventDTO {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: row.starts_at,
    priceCents: row.price_cents,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function escapeLike(input: string): string {
  return input.replace(/[\\%_]/g, '\\$&');
}

export class EventService {
  private readonly db: DatabaseSync;
  private readonly clock: Clock;

  constructor(db: DatabaseSync, clock: Clock) {
    this.db = db;
    this.clock = clock;
  }

  listUpcoming(): EventDTO[] {
    const nowIso = this.clock.now().toISOString();
    const rows = this.db
      .prepare(
        `SELECT * FROM events
         WHERE deleted_at IS NULL AND starts_at > ?
         ORDER BY starts_at ASC`,
      )
      .all(nowIso) as unknown as EventRow[];

    return rows.map(mapEventRow);
  }

  listAdmin(): AdminEventDTO[] {
    const rows = this.db
      .prepare(
        `SELECT e.*,
          COALESCE((SELECT COUNT(*) FROM bookings b WHERE b.event_id = e.id AND b.status = 'CONFIRMED'), 0) AS confirmed_bookings_count
         FROM events e
         WHERE e.deleted_at IS NULL
         ORDER BY e.starts_at ASC`,
      )
      .all() as unknown as AdminEventRow[];

    return rows.map((row) => ({
      ...mapEventRow(row),
      confirmedBookingsCount: row.confirmed_bookings_count,
    }));
  }

  searchUpcoming(filters: SearchEventsInput): EventDTO[] {
    const nowIso = this.clock.now().toISOString();
    const clauses: string[] = ['deleted_at IS NULL', 'starts_at > ?'];
    const params: SQLInputValue[] = [nowIso];

    if (filters.name) {
      clauses.push("LOWER(name) LIKE ? ESCAPE '\\'");
      params.push(`%${escapeLike(filters.name.toLowerCase())}%`);
    }
    if (filters.venue) {
      clauses.push("LOWER(venue) LIKE ? ESCAPE '\\'");
      params.push(`%${escapeLike(filters.venue.toLowerCase())}%`);
    }
    if (filters.category) {
      clauses.push('category = ?');
      params.push(filters.category);
    }
    if (filters.dateFrom) {
      clauses.push('starts_at >= ?');
      params.push(filters.dateFrom);
    }
    if (filters.dateTo) {
      clauses.push('starts_at <= ?');
      params.push(filters.dateTo);
    }
    if (filters.minPrice !== undefined) {
      clauses.push('price_cents >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      clauses.push('price_cents <= ?');
      params.push(filters.maxPrice);
    }

    const sql = `SELECT * FROM events WHERE ${clauses.join(' AND ')} ORDER BY starts_at ASC`;
    const rows = this.db.prepare(sql).all(...params) as unknown as EventRow[];
    return rows.map(mapEventRow);
  }

  getById(id: string): EventDTO {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ? AND deleted_at IS NULL')
      .get(id) as EventRow | undefined;

    if (!row) {
      throw new EventNotFoundError();
    }
    return mapEventRow(row);
  }

  create(input: CreateEventInput): EventDTO {
    const now = this.clock.now();
    if (Date.parse(input.startsAt) <= now.getTime()) {
      throw new ValidationError('Event start date must be in the future.', [
        { field: 'startsAt', issue: 'must be in the future' },
      ]);
    }

    const existing = this.db.prepare('SELECT id FROM events WHERE code = ?').get(input.code);
    if (existing) {
      throw new DuplicateEventCodeError();
    }

    const id = crypto.randomUUID();
    const nowIso = now.toISOString();

    try {
      const row = this.db
        .prepare(
          `INSERT INTO events (
            id, code, name, venue, category, starts_at, price_cents, seats_available, deleted_at, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)
          RETURNING *`,
        )
        .get(
          id,
          input.code,
          input.name,
          input.venue,
          input.category,
          input.startsAt,
          input.priceCents,
          input.seatsAvailable,
          nowIso,
          nowIso,
        ) as unknown as EventRow;

      return mapEventRow(row);
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes('UNIQUE constraint failed')) {
        throw new DuplicateEventCodeError();
      }
      throw err;
    }
  }

  update(id: string, input: UpdateEventInput): EventDTO {
    const existing = this.db
      .prepare('SELECT * FROM events WHERE id = ? AND deleted_at IS NULL')
      .get(id) as EventRow | undefined;

    if (!existing) {
      throw new EventNotFoundError();
    }

    if (input.code && input.code !== existing.code) {
      const conflict = this.db
        .prepare('SELECT id FROM events WHERE code = ? AND id != ?')
        .get(input.code, id);
      if (conflict) {
        throw new DuplicateEventCodeError();
      }
    }

    const nowIso = this.clock.now().toISOString();
    const nextCode = input.code ?? existing.code;
    const nextName = input.name ?? existing.name;
    const nextVenue = input.venue ?? existing.venue;
    const nextCategory = input.category ?? existing.category;
    const nextStartsAt = input.startsAt ?? existing.starts_at;
    if (Date.parse(nextStartsAt) <= this.clock.now().getTime()) {
      throw new ValidationError('Event start date must be in the future.', [
        { field: 'startsAt', issue: 'must be in the future' },
      ]);
    }
    const nextPriceCents = input.priceCents ?? existing.price_cents;
    const nextSeatsAvailable = input.seatsAvailable ?? existing.seats_available;

    try {
      const updated = this.db
        .prepare(
          `UPDATE events
           SET code = ?, name = ?, venue = ?, category = ?, starts_at = ?, price_cents = ?, seats_available = ?, updated_at = ?
           WHERE id = ? AND deleted_at IS NULL
           RETURNING *`,
        )
        .get(
          nextCode,
          nextName,
          nextVenue,
          nextCategory,
          nextStartsAt,
          nextPriceCents,
          nextSeatsAvailable,
          nowIso,
          id,
        ) as unknown as EventRow | undefined;

      if (!updated) {
        throw new EventNotFoundError();
      }
      return mapEventRow(updated);
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes('UNIQUE constraint failed')) {
        throw new DuplicateEventCodeError();
      }
      throw err;
    }
  }

  softDelete(id: string): void {
    const nowIso = this.clock.now().toISOString();
    runInTransaction(this.db, () => {
      const res = this.db
        .prepare(
          `UPDATE events SET deleted_at = ?, updated_at = ?
           WHERE id = ? AND deleted_at IS NULL`,
        )
        .run(nowIso, nowIso, id);

      if (res.changes === 0) {
        throw new EventNotFoundError();
      }

      this.db
        .prepare(
          `UPDATE bookings
           SET status = 'CANCELLED', cancelled_at = ?
           WHERE event_id = ? AND status = 'CONFIRMED'`,
        )
        .run(nowIso, id);
    });
  }

  addSeats(id: string, seats: number): EventDTO {
    const nowIso = this.clock.now().toISOString();
    const row = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ? AND deleted_at IS NULL
         RETURNING *`,
      )
      .get(seats, nowIso, id) as unknown as EventRow | undefined;

    if (!row) {
      throw new EventNotFoundError();
    }
    return mapEventRow(row);
  }
}
