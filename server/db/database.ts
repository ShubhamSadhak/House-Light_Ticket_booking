import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function createDatabase(dbPath: string): DatabaseSync {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(path.resolve(dbPath));
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      venue TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE')),
      starts_at TEXT NOT NULL,
      price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
      seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
      deleted_at TEXT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
      tickets INTEGER NOT NULL CHECK (tickets >= 1),
      unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
      total_price_cents INTEGER NOT NULL CHECK (total_price_cents = unit_price_cents * tickets),
      status TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED', 'CANCELLED')),
      booked_at TEXT NOT NULL,
      cancelled_at TEXT NULL,
      CHECK ((status = 'CANCELLED' AND cancelled_at IS NOT NULL) OR (status = 'CONFIRMED' AND cancelled_at IS NULL))
    );

    CREATE INDEX IF NOT EXISTS events_starts_at_idx
      ON events(starts_at) WHERE deleted_at IS NULL;

    CREATE INDEX IF NOT EXISTS events_category_starts_at_idx
      ON events(category, starts_at);

    CREATE INDEX IF NOT EXISTS events_price_idx
      ON events(price_cents);

    CREATE INDEX IF NOT EXISTS bookings_user_booked_at_idx
      ON bookings(user_id, booked_at DESC);

    CREATE INDEX IF NOT EXISTS bookings_event_status_idx
      ON bookings(event_id, status);
  `);

  return db;
}

export function runInTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // Ignore rollback errors if transaction already rolled back
    }
    throw error;
  }
}
