import type { DatabaseSync } from 'node:sqlite';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.ts';
import { createAuthenticateMiddleware } from './middleware/authenticate.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { createAuthRouter } from './modules/auth/auth.routes.ts';
import { AuthService } from './modules/auth/auth.service.ts';
import { createBookingsRouter } from './modules/bookings/bookings.routes.ts';
import { BookingService } from './modules/bookings/bookings.service.ts';
import { createEventsRouter } from './modules/events/events.routes.ts';
import { EventService } from './modules/events/events.service.ts';
import { SystemClock, type Clock } from './shared/clock.ts';
import {
  BcryptPasswordHasher,
  JwtTokenService,
  type PasswordHasher,
  type TokenService,
} from './shared/security.ts';

export interface AppDependencies {
  db: DatabaseSync;
  clock?: Clock;
  hasher?: PasswordHasher;
  tokenService?: TokenService;
}

export function createApp(deps: AppDependencies): Express {
  const app = express();
  app.set('trust proxy', 1);

  const clock = deps.clock ?? new SystemClock();
  const hasher = deps.hasher ?? new BcryptPasswordHasher(12);
  const tokenService = deps.tokenService ?? new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);

  const allowedOrigins = new Set<string>([
    `http://localhost:${env.PORT}`,
    `http://127.0.0.1:${env.PORT}`,
    'http://localhost:5173',
  ]);
  if (env.APP_URL && env.APP_URL !== 'MY_APP_URL') {
    allowedOrigins.add(env.APP_URL.replace(/\/$/, ''));
  }
  if (env.CORS_ORIGIN) {
    allowedOrigins.add(env.CORS_ORIGIN.replace(/\/$/, ''));
  }

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.has(origin) || origin.endsWith('.run.app')) {
          callback(null, true);
          return;
        }
        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '64kb' }));

  const authService = new AuthService(deps.db, hasher, tokenService, clock);
  const eventService = new EventService(deps.db, clock);
  const bookingService = new BookingService(deps.db, clock);
  const authenticate = createAuthenticateMiddleware(tokenService);

  app.get('/api/health', (_req, res) => {
    try {
      deps.db.prepare('SELECT 1').get();
      res.json({ status: 'ok', database: 'connected' });
    } catch {
      res.status(503).json({ status: 'error', database: 'disconnected' });
    }
  });

  app.use('/api/auth', createAuthRouter(authService, tokenService));
  app.use('/api/events', createEventsRouter(eventService, bookingService, authenticate));
  app.use('/api/bookings', createBookingsRouter(bookingService, authenticate));

  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'API endpoint not found.',
      },
    });
  });

  app.use(errorHandler);

  return app;
}
