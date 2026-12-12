import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env.ts';
import type { EventCategory } from '../domain/types.ts';
import type { PasswordHasher } from '../shared/security.ts';

interface SeedEvent {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
}

const SEED_EVENTS: SeedEvent[] = [
  {
    code: 'ROCK-2027-01',
    name: 'Rock Night: Neon Echoes Tour',
    venue: 'Netaji Indoor Stadium, Kolkata',
    category: 'CONCERT',
    startsAt: '2027-01-20T14:00:00.000Z',
    priceCents: 149900,
    seatsAvailable: 120,
  },
  {
    code: 'DEVCONF-27',
    name: 'Systems & Distributed Engineering Summit',
    venue: 'Biswa Bangla Convention Centre, Kolkata',
    category: 'CONFERENCE',
    startsAt: '2027-01-28T04:00:00.000Z',
    priceCents: 299900,
    seatsAvailable: 45,
  },
  {
    code: 'DERBY-KOL-27',
    name: 'Bengal Premier Football Derby',
    venue: 'Salt Lake Stadium, Kolkata',
    category: 'SPORTS',
    startsAt: '2027-02-06T13:30:00.000Z',
    priceCents: 49900,
    seatsAvailable: 4,
  },
  {
    code: 'TAGORE-STAGE',
    name: 'Red Oleanders — Contemporary Stage Adaptation',
    venue: 'Rabindra Sadan, Kolkata',
    category: 'THEATRE',
    startsAt: '2027-02-14T13:00:00.000Z',
    priceCents: 79900,
    seatsAvailable: 32,
  },
  {
    code: 'JAZZ-NCPA-27',
    name: 'Midnight Brass & Acoustic Quartet',
    venue: 'NCPA Tata Theatre, Mumbai',
    category: 'CONCERT',
    startsAt: '2027-02-22T14:30:00.000Z',
    priceCents: 199900,
    seatsAvailable: 0,
  },
  {
    code: 'AI-CRAFT-27',
    name: 'Frontend & Design Systems Forum',
    venue: 'Science City Auditorium, Kolkata',
    category: 'CONFERENCE',
    startsAt: '2027-03-04T04:30:00.000Z',
    priceCents: 129900,
    seatsAvailable: 88,
  },
  {
    code: 'EDEN-T20-27',
    name: 'Calcutta Knights Floodlight T20 Clash',
    venue: 'Eden Gardens, Kolkata',
    category: 'SPORTS',
    startsAt: '2027-03-15T14:00:00.000Z',
    priceCents: 249900,
    seatsAvailable: 3,
  },
  {
    code: 'SYMPHONY-BLR',
    name: 'Chamber Orchestra Under the Dome',
    venue: 'Chowdiah Memorial Hall, Bengaluru',
    category: 'CONCERT',
    startsAt: '2027-03-27T13:30:00.000Z',
    priceCents: 499900,
    seatsAvailable: 18,
  },
  {
    code: 'NOIR-PLAY-27',
    name: 'The Last Matinee at Strand Road',
    venue: 'Kamani Auditorium, New Delhi',
    category: 'THEATRE',
    startsAt: '2027-04-05T13:00:00.000Z',
    priceCents: 29900,
    seatsAvailable: 64,
  },
  {
    code: 'CLOUD-INDIA',
    name: 'Cloud Native & Platform Engineering Day',
    venue: 'Palace Grounds, Bengaluru',
    category: 'CONFERENCE',
    startsAt: '2027-04-18T04:00:00.000Z',
    priceCents: 349900,
    seatsAvailable: 150,
  },
  {
    code: 'HOOP-FINAL-27',
    name: 'National Basketball Finals Night',
    venue: 'Jawaharlal Nehru Indoor Arena, New Delhi',
    category: 'SPORTS',
    startsAt: '2027-05-02T13:30:00.000Z',
    priceCents: 89900,
    seatsAvailable: 54,
  },
  {
    code: 'INDIE-FOLK-27',
    name: 'Riverbank Indie & Baul Collective',
    venue: 'Nazrul Mancha, Kolkata',
    category: 'CONCERT',
    startsAt: '2027-05-16T13:00:00.000Z',
    priceCents: 59900,
    seatsAvailable: 95,
  },
  {
    code: 'AUTUMN-OPERA-26',
    name: 'Autumn Prelude Gala (Archive)',
    venue: 'Kala Mandir, Kolkata',
    category: 'THEATRE',
    startsAt: '2026-11-15T13:00:00.000Z',
    priceCents: 119900,
    seatsAvailable: 12,
  },
];

export async function seedDatabase(db: DatabaseSync, hasher: PasswordHasher): Promise<void> {
  const now = new Date().toISOString();

  // Seed admin from environment variables if explicitly configured
  if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
    const email = env.ADMIN_EMAIL.trim().toLowerCase();
    const existing = db.prepare('SELECT id, role FROM users WHERE email = ?').get(email) as
      | { id: string; role: string }
      | undefined;

    const hash = await hasher.hash(env.ADMIN_PASSWORD);
    if (!existing) {
      db.prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'ADMIN', ?, ?)`,
      ).run(crypto.randomUUID(), 'House Lights Admin', email, hash, now, now);
    } else {
      db.prepare(
        `UPDATE users SET password_hash = ?, role = 'ADMIN', updated_at = ? WHERE id = ?`,
      ).run(hash, now, existing.id);
    }
  }

  // Only seed initial events when the events table is empty so admin deletions persist
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM events').get() as { cnt: number };
  if (countRow.cnt === 0) {
    const insertEvent = db.prepare(
      `INSERT OR IGNORE INTO events (
        id, code, name, venue, category, starts_at, price_cents, seats_available, deleted_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
    );

    for (const evt of SEED_EVENTS) {
      insertEvent.run(
        crypto.randomUUID(),
        evt.code,
        evt.name,
        evt.venue,
        evt.category,
        evt.startsAt,
        evt.priceCents,
        evt.seatsAvailable,
        now,
        now,
      );
    }
  }
}
