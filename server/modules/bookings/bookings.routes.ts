import { Router } from 'express';
import type { AuthenticatedRequest } from '../../middleware/authenticate.ts';
import { validateParams } from '../../middleware/validate.ts';
import { bookingIdParamSchema } from './bookings.schemas.ts';
import type { BookingService } from './bookings.service.ts';

export function createBookingsRouter(
  bookingService: BookingService,
  authenticate: ReturnType<typeof import('../../middleware/authenticate.ts').createAuthenticateMiddleware>,
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', (req: AuthenticatedRequest, res) => {
    const bookings = bookingService.getMyBookings(req.user!.id);
    res.json({ data: bookings });
  });

  router.post('/:id/cancel', validateParams(bookingIdParamSchema), (req: AuthenticatedRequest, res, next) => {
    try {
      const updated = bookingService.cancel(req.user!.id, String(req.params.id));
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
