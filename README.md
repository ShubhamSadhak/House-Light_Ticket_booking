# House Lights — Event Ticket Booking System

A full-stack event discovery and ticket booking application built for the TDD Kata. Users can register, sign in, search upcoming events, book tickets, view their bookings, and cancel eligible bookings. Administrators can create, update, and remove events and increase available ticket inventory.

## Features

### User
- Register and log in with email/password authentication.
- Browse upcoming events and search by name, venue, category, date range, and ticket price range.
- Book one or more tickets while inventory is available.
- View personal booking history and cancel confirmed bookings before the event starts.

### Administrator
- Create, update, and soft-delete events.
- Add seats to an existing event.
- View event inventory and confirmed booking counts.

### Business rules enforced by the API
- Event codes are normalized to uppercase and unique.
- Ticket counts must be positive whole numbers.
- Booking inventory is decremented atomically inside a database transaction; concurrent requests cannot oversell available seats.
- Events that have started or are in the past cannot be booked.
- A booking stores the unit ticket price and total paid at booking time.
- Only the booking owner can cancel; cancellation is allowed once and only before the event starts.
- Successful cancellation restores the booked ticket count exactly once.
- Event deletion is a soft delete; the event is hidden and its confirmed bookings are marked cancelled.

## Technology stack

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite using Node's built-in `node:sqlite` API |
| Validation | Zod |
| Authentication | JWT, bcryptjs, HttpOnly session cookie |
| Security | Helmet, CORS, authentication rate limiting |
| Tests | Node test runner, `tsx`, HTTP-level integration tests |
| Coverage | Node.js built-in test coverage (`--experimental-test-coverage`) |

## Project structure

```text
.
├── server.ts                  # Application entry point
├── server/
│   ├── app.ts                 # Express app composition
│   ├── config/                # Environment configuration
│   ├── db/                    # SQLite schema, transactions and seed data
│   ├── domain/                # Domain types and errors
│   ├── middleware/            # Authentication, role and validation middleware
│   ├── modules/
│   │   ├── auth/              # Registration, login and admin bootstrap
│   │   ├── events/            # Event CRUD, search and inventory
│   │   └── bookings/          # Booking and cancellation workflows
│   ├── shared/                # Clock and security abstractions
│   └── tests/                 # Backend integration tests
├── src/
│   ├── api/                   # API client and endpoint functions
│   ├── components/            # Reusable UI components
│   ├── context/               # Authentication, theme and toast state
│   ├── pages/                 # Application pages
│   └── routes/                # Protected route guards
├── prompts/                  # Original AI conversation exports (add before submission)
└── docs/screenshots/          # Final application screenshots (add before submission)
```

## Prerequisites

- Node.js **22.16 or newer** (the backend uses the built-in `node:sqlite` module and the test command uses Node's built-in TypeScript stripping and coverage support).
- npm 10 or a compatible npm release.

Check your versions:

```bash
node --version
npm --version
```

## Local setup

1. Clone or extract the repository and enter its root directory.
2. Install dependencies:

   ```bash
   npm install
   ```

   The project pins `esbuild` to a Vite 8-compatible release. If you previously attempted installation with the older dependency set, close any running Node processes, remove the incomplete install, and retry:

   ```powershell
   Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
   Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue
   npm install
   ```

3. Create your local environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use `Copy-Item .env.example .env`.

4. Set `JWT_SECRET` in `.env` to a long random secret (at least 32 random characters is recommended). Keep it unchanged between restarts so existing tokens remain verifiable.
5. Optionally set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to configure the initial administrator through environment-based bootstrap. If these are not set, the first administrator can be claimed through the publicly reachable `POST /api/auth/setup-admin` endpoint. This first-claim flow is not protected by a separate setup secret, so only use it while the application is behind a private network or access restriction. For a public deployment, configure both admin variables before exposing the app.
6. Start the application:

   ```bash
   npm run dev
   ```

The Express server and Vite development middleware run together at `http://localhost:3000` by default. The SQLite database is created at `data/events.db`; its directory is created automatically. The database file is persistent and is intentionally excluded from Git.

## Useful commands

| Command | Description |
|---|---|
| `npm run dev` | Start the backend and Vite development server |
| `npm run build` | Build the React frontend into `dist/` |
| `npm run start` | Start the server in production mode (build first) |
| `npm run preview` | Preview the Vite build |
| `npm run lint` | Run TypeScript type checking |
| `npm test` | Run backend integration tests |
| `npm run test:coverage` | Run tests and print Node.js built-in coverage summary in the terminal |

For a production-style local run, set `NODE_ENV=production` in `.env`, then run:

```bash
npm run build
npm run start
```

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | No | `development`, `test`, or `production` |
| `PORT` | No | HTTP port; defaults to `3000` |
| `JWT_SECRET` | Yes for stable deployments | Secret used to sign and verify JWTs |
| `JWT_EXPIRES_IN` | No | JWT lifetime; defaults to `1h` |
| `ADMIN_EMAIL` | No | Optional initial admin email (used by seed/bootstrap logic) |
| `ADMIN_PASSWORD` | No | Optional initial admin password |
| `SQLITE_DB_PATH` | No | SQLite file path; defaults to `data/events.db` |
| `CORS_ORIGIN` | No | Additional allowed browser origin |
| `APP_URL` | No | Public application URL for deployment configuration |

Never commit `.env`, database files, access tokens, or real credentials.

## API overview

All API routes are prefixed with `/api`. Protected endpoints require a valid bearer token or the session cookie set by the authentication endpoints.

### Authentication

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a standard user |
| `POST` | `/api/auth/login` | Public | Log in |
| `POST` | `/api/auth/logout` | Public/session | Clear the session cookie |
| `GET` | `/api/auth/session` | Public/session | Read the current session |
| `GET` | `/api/auth/bootstrap-status` | Public | Check whether an admin is configured |
| `POST` | `/api/auth/setup-admin` | Initial setup | Claim the first admin account |

### Events

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/events` | Authenticated | List upcoming events |
| `GET` | `/api/events/search` | Authenticated | Search/filter upcoming events |
| `GET` | `/api/events/:id` | Authenticated | Get event details |
| `GET` | `/api/events/admin` | Admin | List admin event data |
| `POST` | `/api/events` | Admin | Create an event |
| `PUT` | `/api/events/:id` | Admin | Update an event |
| `DELETE` | `/api/events/:id` | Admin | Soft-delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Increase available inventory |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets |

Search query parameters: `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, and `maxPrice`. Price values are integer minor currency units (paise). Date-only `dateTo` values include the full UTC calendar day.

Example booking request:

```http
POST /api/events/{eventId}/book
Authorization: Bearer <token>
Content-Type: application/json

{"tickets": 2}
```

### Bookings

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/bookings/me` | Authenticated | List the current user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Booking owner | Cancel a confirmed booking before the event starts |

### Health

`GET /api/health` reports application and database connectivity.

## Database notes

The SQLite schema is initialized in `server/db/database.ts`. It includes `users`, `events`, and `bookings` tables, foreign-key constraints, check constraints, and indexes for event dates/categories/prices and user booking history. Booking and cancellation operations use explicit transactions. Integration tests use an isolated in-memory SQLite database; the running application uses the persistent file configured by `SQLITE_DB_PATH`.

## Test environment isolation

The integration test suite uses an in-memory SQLite database and creates its own administrator through `POST /api/auth/setup-admin`. The test file clears `ADMIN_PASSWORD` in the imported test-process configuration so a developer's local `.env` or a deployment bootstrap password cannot disable that test-only setup flow. This does not modify the `.env` file or production runtime configuration.

## Testing and test report

Run the test suite:

```bash
npm test
```

Generate coverage:

```bash
npm run test:coverage
```

The integration suite exercises authentication, authorization, event creation and search, duplicate event codes, invalid ticket counts, concurrent bookings, inventory updates, price snapshots, booking ownership, cancellation, event start-time boundaries, and soft deletion.

**Submission evidence:** After running the commands, paste the actual terminal output below and include the actual coverage summary in your submission. Node.js built-in coverage prints its report in the terminal; it does not create an LCOV or HTML report. Do not report a pass percentage until the test run has completed.

```text
Test command: npm test
Result: PENDING — run locally and replace this line with the actual result.

Coverage command: npm run test:coverage
Result: PENDING — run locally and replace this line with the actual summary.
```

## Screenshots

Add genuine screenshots captured from your running application to `docs/screenshots/` and embed them here. Recommended captures:

- `01-events-dashboard.png` — upcoming events and search filters.
- `02-event-details.png` — event detail and ticket booking.
- `03-my-bookings.png` — the signed-in user's booking history.
- `04-admin-events.png` — admin event management.
- `05-admin-event-form.png` — create/update event form.

Do not use mockups in place of screenshots of the implemented application.

## My AI Usage

### Tools used

- **ChatGPT (OpenAI):** Used during the review and hardening pass documented in this repository update.

### How I used AI

I used ChatGPT to review the submitted source against the Event Ticket Booking System assessment requirements. In this review/refactor session, it helped identify missing documentation, propose additional backend integration scenarios, and implement targeted changes to event update validation, date-range filtering, the test commands, environment-variable guidance, and the README structure. I reviewed the proposed changes and retained the existing application architecture rather than replacing the project.

### Review and verification

I inspected the affected TypeScript files and validated their syntax with Node's TypeScript strip-types check. I also validated `package.json` as JSON. I attempted to install project dependencies so the full test/build checks could run, but dependency installation did not complete in the review environment. Therefore, no successful test, coverage, lint, or production-build result is claimed here. These checks must be run after dependencies are installed.

### Reflection

AI was useful for turning a broad assessment checklist into specific code and documentation changes, and for identifying edge cases that deserved explicit tests. AI-generated changes still require local execution and review; this environment did not permit a complete runtime verification, so the test and build results remain outstanding.

### Prompt history

This README entry describes the ChatGPT use in the review/refactor session only. The assessment requires complete, unedited exports of every AI session used for the whole project, including earlier implementation sessions and any other AI tools. Add those original exports to `prompts/` (or permitted public share links) before submission. Do not summarize, rewrite, or fabricate conversation history. Redact credentials, personal information, and local file paths as required.

## Development approach

For future changes, follow the Red-Green-Refactor loop:

1. Add a focused failing test for the requirement.
2. Run the relevant test and confirm it fails for the expected reason (Red).
3. Implement the smallest change that makes it pass (Green).
4. Refactor while keeping the test suite green (Refactor).
5. Commit the test and implementation with a descriptive message. Add the required AI co-author trailer to commits where AI assistance was used, as specified by the assessment.

The provided source archive does not include its original Git metadata. Preserve and submit the real repository history separately if available; do not invent historical commits.
