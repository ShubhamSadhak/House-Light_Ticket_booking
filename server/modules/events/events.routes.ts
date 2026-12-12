import { Router, type Request } from 'express';
import type { AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { requireRole } from '../../middleware/requireRole.ts';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate.ts';
import { bookTicketsSchema } from '../bookings/bookings.schemas.ts';
import type { BookingService } from '../bookings/bookings.service.ts';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
  uuidParamSchema,
  type SearchEventsInput,
} from './events.schemas.ts';
import type { EventService } from './events.service.ts';

export function createEventsRouter(
  eventService: EventService,
  bookingService: BookingService,
  authenticate: ReturnType<typeof import('../../middleware/authenticate.ts').createAuthenticateMiddleware>,
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/', (_req, res) => {
    const events = eventService.listUpcoming();
    res.json({ data: events });
  });

  router.get('/admin', requireRole('ADMIN'), (_req, res) => {
    const events = eventService.listAdmin();
    res.json({ data: events });
  });

  router.get('/search', validateQuery(searchEventsSchema), (req, res) => {
    const filters = (req as Request & { validatedQuery: SearchEventsInput }).validatedQuery;
    const events = eventService.searchUpcoming(filters);
    res.json({ data: events });
  });

  router.get('/:id', validateParams(uuidParamSchema), (req, res, next) => {
    try {
      const event = eventService.getById(String(req.params.id));
      res.json(event);
    } catch (err) {
      next(err);
    }
  });

  router.post('/', requireRole('ADMIN'), validateBody(createEventSchema), (req, res, next) => {
    try {
      const created = eventService.create(req.body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.put(
    '/:id',
    requireRole('ADMIN'),
    validateParams(uuidParamSchema),
    validateBody(updateEventSchema),
    (req, res, next) => {
      try {
        const updated = eventService.update(String(req.params.id), req.body);
        res.status(200).json(updated);
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete('/:id', requireRole('ADMIN'), validateParams(uuidParamSchema), (req, res, next) => {
    try {
      eventService.softDelete(String(req.params.id));
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/:id/add-seats',
    requireRole('ADMIN'),
    validateParams(uuidParamSchema),
    validateBody(addSeatsSchema, 'INVALID_SEAT_COUNT'),
    (req, res, next) => {
      try {
        const updated = eventService.addSeats(String(req.params.id), req.body.seats);
        res.status(200).json(updated);
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/:id/book',
    validateParams(uuidParamSchema),
    validateBody(bookTicketsSchema, 'INVALID_TICKET_COUNT'),
    (req: AuthenticatedRequest, res, next) => {
      try {
        const booking = bookingService.book(req.user!.id, String(req.params.id), req.body.tickets);
        res.status(201).json(booking);
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
