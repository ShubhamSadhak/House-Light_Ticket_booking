import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../app.ts';
import { createDatabase } from '../db/database.ts';
import { env } from '../config/env.ts';
import { FixedClock } from '../shared/clock.ts';
import { BcryptPasswordHasher } from '../shared/security.ts';

interface ApiResponse {
  status: number;
  body: Record<string, unknown> | null;
}

async function request(
  baseUrl: string,
  method: string,
  path: string,
  opts?: { body?: unknown; token?: string },
): Promise<ApiResponse> {
  const headers: Record<string, string> = {};
  if (opts?.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (opts?.token) {
    headers['Authorization'] = `Bearer ${opts.token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const text = await res.text();
  let parsed: Record<string, unknown> | null = null;
  if (text) {
    parsed = JSON.parse(text) as Record<string, unknown>;
  }
  return { status: res.status, body: parsed };
}

describe('House Lights API & Business Rules', () => {
  // The test suite creates its own first admin through /setup-admin.
  // Ignore developer/deployment bootstrap credentials loaded from .env so
  // the suite behaves identically on every machine. This mutation is limited
  // to this isolated test process and does not affect production startup.
  env.ADMIN_PASSWORD = '';

  const clock = new FixedClock('2027-01-01T10:00:00.000Z');
  const db = createDatabase(':memory:');
  const hasher = new BcryptPasswordHasher(4); // fast cost in tests
  const app = createApp({ db, clock, hasher });

  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let userToken = '';
  let secondUserToken = '';

  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    db.close();
  });

  it('A1-A8: Auth registration, case-insensitive email uniqueness, login, role stripping, and guards', async () => {
    // Admin bootstrap
    const adminRes = await request(baseUrl, 'POST', '/api/auth/setup-admin', {
      body: { name: 'Admin One', email: 'Admin@Example.com', password: 'Password1' },
    });
    assert.equal(adminRes.status, 201);
    adminToken = adminRes.body?.token as string;
    assert.equal((adminRes.body?.user as { role: string }).role, 'ADMIN');

    // Register user (even if sending role: ADMIN, it must strip and assign USER)
    const regRes = await request(baseUrl, 'POST', '/api/auth/register', {
      body: {
        name: 'Asha Roy',
        email: 'Asha@Example.com',
        password: 'Password1',
        role: 'ADMIN',
      },
    });
    assert.equal(regRes.status, 201);
    userToken = regRes.body?.token as string;
    const regUser = regRes.body?.user as { role: string; passwordHash?: string };
    assert.equal(regUser.role, 'USER');
    assert.equal(regUser.passwordHash, undefined);

    // Duplicate email (case-insensitive)
    const dupRes = await request(baseUrl, 'POST', '/api/auth/register', {
      body: { name: 'Asha Two', email: 'asha@example.com', password: 'Password1' },
    });
    assert.equal(dupRes.status, 409);
    assert.equal((dupRes.body?.error as { code: string }).code, 'EMAIL_TAKEN');

    // Second user for ownership tests
    const reg2 = await request(baseUrl, 'POST', '/api/auth/register', {
      body: { name: 'Rohan Das', email: 'rohan@example.com', password: 'Password1' },
    });
    assert.equal(reg2.status, 201);
    secondUserToken = reg2.body?.token as string;

    // Wrong password vs unknown email return identical 401
    const badPw = await request(baseUrl, 'POST', '/api/auth/login', {
      body: { email: 'asha@example.com', password: 'WrongPassword1' },
    });
    const badEmail = await request(baseUrl, 'POST', '/api/auth/login', {
      body: { email: 'nobody@example.com', password: 'Password1' },
    });
    assert.equal(badPw.status, 401);
    assert.equal(badEmail.status, 401);
    assert.equal((badPw.body?.error as { code: string }).code, 'INVALID_CREDENTIALS');
    assert.equal((badEmail.body?.error as { code: string }).code, 'INVALID_CREDENTIALS');

    // Unauthenticated access returns 401
    const noAuth = await request(baseUrl, 'GET', '/api/events');
    assert.equal(noAuth.status, 401);

    // Non-admin on admin route returns 403
    const nonAdmin = await request(baseUrl, 'POST', '/api/events', {
      token: userToken,
      body: {
        code: 'TEST-1',
        name: 'Test',
        venue: 'Hall',
        category: 'CONCERT',
        startsAt: '2027-02-01T10:00:00.000Z',
        priceCents: 50000,
        seatsAvailable: 10,
      },
    });
    assert.equal(nonAdmin.status, 403);
  });

  it('E1-E9 & BR-1: Events CRUD, unique normalized code, and soft delete', async () => {
    const create1 = await request(baseUrl, 'POST', '/api/events', {
      token: adminToken,
      body: {
        code: 'rock-1',
        name: 'Rock Night',
        venue: 'Netaji Indoor Stadium',
        category: 'CONCERT',
        startsAt: '2027-02-10T14:00:00.000Z',
        priceCents: 149900,
        seatsAvailable: 10,
      },
    });
    assert.equal(create1.status, 201);
    assert.equal(create1.body?.code, 'ROCK-1');
    const eventId = create1.body?.id as string;

    // BR-1: Duplicate event code (case-insensitive)
    const dupCode = await request(baseUrl, 'POST', '/api/events', {
      token: adminToken,
      body: {
        code: 'ROCK-1',
        name: 'Another Show',
        venue: 'Hall B',
        category: 'CONCERT',
        startsAt: '2027-03-01T14:00:00.000Z',
        priceCents: 10000,
        seatsAvailable: 20,
      },
    });
    assert.equal(dupCode.status, 409);
    assert.equal((dupCode.body?.error as { code: string }).code, 'DUPLICATE_EVENT_CODE');

    // Create second event for search & price snapshot tests
    const create2 = await request(baseUrl, 'POST', '/api/events', {
      token: adminToken,
      body: {
        code: 'CONF-27',
        name: 'Systems Summit',
        venue: 'Biswa Bangla Centre',
        category: 'CONFERENCE',
        startsAt: '2027-03-15T09:00:00.000Z',
        priceCents: 299900,
        seatsAvailable: 15,
      },
    });
    assert.equal(create2.status, 201);

    // Search filters (S1-S8)
    const searchRes = await request(
      baseUrl,
      'GET',
      '/api/events/search?name=rock&category=CONCERT&minPrice=100000&maxPrice=200000',
      { token: userToken },
    );
    assert.equal(searchRes.status, 200);
    assert.equal((searchRes.body?.data as unknown[]).length, 1);

    // Date-only end bounds include events throughout that calendar day.
    const inclusiveDateSearch = await request(
      baseUrl,
      'GET',
      '/api/events/search?dateFrom=2027-03-15&dateTo=2027-03-15',
      { token: userToken },
    );
    assert.equal(inclusiveDateSearch.status, 200);
    assert.equal((inclusiveDateSearch.body?.data as Array<{ code: string }>).some((event) => event.code === 'CONF-27'), true);

    // Invalid range returns 400
    const badRange = await request(
      baseUrl,
      'GET',
      '/api/events/search?minPrice=5000&maxPrice=1000',
      { token: userToken },
    );
    assert.equal(badRange.status, 400);

    // Update keeping own code succeeds
    const updateSelf = await request(baseUrl, 'PUT', `/api/events/${eventId}`, {
      token: adminToken,
      body: { code: 'ROCK-1', name: 'Rock Night Live' },
    });
    assert.equal(updateSelf.status, 200);
    assert.equal(updateSelf.body?.name, 'Rock Night Live');

    // Updating an event to an already-used code must be rejected.
    const duplicateUpdate = await request(baseUrl, 'PUT', `/api/events/${eventId}`, {
      token: adminToken,
      body: { code: 'CONF-27' },
    });
    assert.equal(duplicateUpdate.status, 409);
    assert.equal((duplicateUpdate.body?.error as { code: string }).code, 'DUPLICATE_EVENT_CODE');

    // Updating an event to a past date must be rejected without changing the record.
    const pastDateUpdate = await request(baseUrl, 'PUT', `/api/events/${eventId}`, {
      token: adminToken,
      body: { startsAt: '2026-12-31T23:59:59.000Z' },
    });
    assert.equal(pastDateUpdate.status, 400);
    const unchangedEvent = await request(baseUrl, 'GET', `/api/events/${eventId}`, { token: userToken });
    assert.equal(unchangedEvent.body?.startsAt, '2027-02-10T14:00:00.000Z');
  });

  it('B1-B10 & BR-2/3/4: Concurrency, price snapshot, validation, and FixedClock boundary', async () => {
    // Find ROCK-1
    const list = await request(baseUrl, 'GET', '/api/events', { token: userToken });
    const events = list.body?.data as Array<{ id: string; code: string; seatsAvailable: number }>;
    const rockEvent = events.find((e) => e.code === 'ROCK-1')!;
    assert.equal(rockEvent.seatsAvailable, 10);

    // B2: Invalid ticket counts
    for (const bad of [0, -1, 1.5, '2', null]) {
      const r = await request(baseUrl, 'POST', `/api/events/${rockEvent.id}/book`, {
        token: userToken,
        body: { tickets: bad },
      });
      assert.equal(r.status, 400);
    }
    const afterInvalidRequests = await request(baseUrl, 'GET', `/api/events/${rockEvent.id}`, { token: userToken });
    assert.equal(afterInvalidRequests.body?.seatsAvailable, 10, 'Invalid booking requests must not change inventory');

    // Unknown events return 404 and do not create bookings.
    const missingEvent = await request(baseUrl, 'POST', `/api/events/00000000-0000-4000-8000-000000000000/book`, {
      token: userToken, body: { tickets: 1 },
    });
    assert.equal(missingEvent.status, 404);

    // Regular users cannot add inventory or delete events.
    const forbiddenAddSeats = await request(baseUrl, 'POST', `/api/events/${rockEvent.id}/add-seats`, {
      token: userToken, body: { seats: 2 },
    });
    assert.equal(forbiddenAddSeats.status, 403);
    const forbiddenDelete = await request(baseUrl, 'DELETE', `/api/events/${rockEvent.id}`, { token: userToken });
    assert.equal(forbiddenDelete.status, 403);

    // B8: 20 concurrent requests for 1 ticket each on 10 seats -> exactly 10 succeed
    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        request(baseUrl, 'POST', `/api/events/${rockEvent.id}/book`, {
          token: userToken,
          body: { tickets: 1 },
        }),
      ),
    );
    const successes = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);
    assert.equal(successes.length, 10);
    assert.equal(conflicts.length, 10);

    // Verify 0 seats remaining
    const afterBook = await request(baseUrl, 'GET', `/api/events/${rockEvent.id}`, {
      token: userToken,
    });
    assert.equal(afterBook.body?.seatsAvailable, 0);

    // B10: Add seats
    const addSeatsRes = await request(baseUrl, 'POST', `/api/events/${rockEvent.id}/add-seats`, {
      token: adminToken,
      body: { seats: 5 },
    });
    assert.equal(addSeatsRes.status, 200);
    assert.equal(addSeatsRes.body?.seatsAvailable, 5);

    // B7: Price snapshot stays locked when event price changes
    const firstBookingId = successes[0].body?.id as string;
    await request(baseUrl, 'PUT', `/api/events/${rockEvent.id}`, {
      token: adminToken,
      body: { priceCents: 299900 },
    });
    const myBookings = await request(baseUrl, 'GET', '/api/bookings/me', { token: userToken });
    const storedBooking = (myBookings.body?.data as Array<{ id: string; totalPriceCents: number }>).find(
      (b) => b.id === firstBookingId,
    )!;
    assert.equal(storedBooking.totalPriceCents, 149900);

    // C3: Another user cancelling returns 403 NOT_BOOKING_OWNER
    const otherCancel = await request(baseUrl, 'POST', `/api/bookings/${firstBookingId}/cancel`, {
      token: secondUserToken,
    });
    assert.equal(otherCancel.status, 403);
    assert.equal((otherCancel.body?.error as { code: string }).code, 'NOT_BOOKING_OWNER');

    // C6: Two concurrent cancel requests for same booking -> one 200, one 409
    const [c1, c2] = await Promise.all([
      request(baseUrl, 'POST', `/api/bookings/${firstBookingId}/cancel`, { token: userToken }),
      request(baseUrl, 'POST', `/api/bookings/${firstBookingId}/cancel`, { token: userToken }),
    ]);
    const cancelStatuses = [c1.status, c2.status].sort();
    assert.deepEqual(cancelStatuses, [200, 409]);

    // Seats restored exactly once (5 + 1 = 6)
    const afterCancel = await request(baseUrl, 'GET', `/api/events/${rockEvent.id}`, {
      token: userToken,
    });
    assert.equal(afterCancel.body?.seatsAvailable, 6);

    // B6 & C5: FixedClock at exact event start rejects booking and cancellation
    clock.set('2027-02-10T14:00:00.000Z');
    const startedBook = await request(baseUrl, 'POST', `/api/events/${rockEvent.id}/book`, {
      token: userToken,
      body: { tickets: 1 },
    });
    assert.equal(startedBook.status, 409);
    assert.equal((startedBook.body?.error as { code: string }).code, 'EVENT_ALREADY_STARTED');

    const secondBookingId = successes[1].body?.id as string;
    const startedCancel = await request(baseUrl, 'POST', `/api/bookings/${secondBookingId}/cancel`, {
      token: userToken,
    });
    assert.equal(startedCancel.status, 409);
    assert.equal((startedCancel.body?.error as { code: string }).code, 'EVENT_ALREADY_STARTED');
  });

  it('E8: Soft delete hides event and cancels confirmed bookings', async () => {
    clock.set('2027-01-01T10:00:00.000Z');
    const list = await request(baseUrl, 'GET', '/api/events', { token: userToken });
    const conf = (list.body?.data as Array<{ id: string; code: string }>).find(
      (e) => e.code === 'CONF-27',
    )!;

    const missingBookingCancel = await request(baseUrl, 'POST', '/api/bookings/00000000-0000-4000-8000-000000000000/cancel', {
      token: secondUserToken,
    });
    assert.equal(missingBookingCancel.status, 404);

    const bookRes = await request(baseUrl, 'POST', `/api/events/${conf.id}/book`, {
      token: secondUserToken,
      body: { tickets: 2 },
    });
    assert.equal(bookRes.status, 201);

    const delRes = await request(baseUrl, 'DELETE', `/api/events/${conf.id}`, {
      token: adminToken,
    });
    assert.equal(delRes.status, 204);

    const getDeleted = await request(baseUrl, 'GET', `/api/events/${conf.id}`, {
      token: userToken,
    });
    assert.equal(getDeleted.status, 404);

    const bookingsRes = await request(baseUrl, 'GET', '/api/bookings/me', {
      token: secondUserToken,
    });
    const cancelledBooking = (bookingsRes.body?.data as Array<{ eventId: string; status: string }>).find(
      (b) => b.eventId === conf.id,
    )!;
    assert.equal(cancelledBooking.status, 'CANCELLED');
  });
});
