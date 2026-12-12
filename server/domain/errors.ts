import type { ErrorDetail } from './types.ts';

export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ErrorDetail[];
  public readonly meta?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: ErrorDetail[],
    meta?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
    this.status = status;
    this.code = code;
    this.details = details;
    this.meta = meta;
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details?: ErrorDetail[], code = 'VALIDATION_ERROR') {
    super(400, code, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required', code = 'UNAUTHORIZED') {
    super(401, code, message);
  }
}

export class InvalidCredentialsError extends AppError {
  constructor() {
    super(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action.', code = 'FORBIDDEN') {
    super(403, code, message);
  }
}

export class EmailTakenError extends AppError {
  constructor() {
    super(409, 'EMAIL_TAKEN', 'An account with this email already exists.', [
      { field: 'email', issue: 'already registered' },
    ]);
  }
}

export class DuplicateEventCodeError extends AppError {
  constructor() {
    super(409, 'DUPLICATE_EVENT_CODE', 'This event code is already used. Try another one.', [
      { field: 'code', issue: 'already exists' },
    ]);
  }
}

export class EventNotFoundError extends AppError {
  constructor() {
    super(404, 'EVENT_NOT_FOUND', 'This event is no longer available.');
  }
}

export class InsufficientSeatsError extends AppError {
  constructor(availableSeats: number) {
    super(
      409,
      'INSUFFICIENT_SEATS',
      availableSeats === 0
        ? 'This event is sold out.'
        : `Only ${availableSeats} ${availableSeats === 1 ? 'seat is' : 'seats are'} available for this event.`,
      [{ field: 'tickets', issue: 'exceeds seats available' }],
      { availableSeats },
    );
  }
}

export class EventAlreadyStartedError extends AppError {
  constructor(message = 'This event has already started.') {
    super(409, 'EVENT_ALREADY_STARTED', message);
  }
}

export class BookingNotFoundError extends AppError {
  constructor() {
    super(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
  }
}

export class NotBookingOwnerError extends AppError {
  constructor() {
    super(403, 'NOT_BOOKING_OWNER', 'You can only cancel your own bookings.');
  }
}

export class BookingAlreadyCancelledError extends AppError {
  constructor() {
    super(409, 'BOOKING_ALREADY_CANCELLED', 'This booking has already been cancelled.');
  }
}

export class AdminAlreadyClaimedError extends AppError {
  constructor() {
    super(409, 'ADMIN_ALREADY_CONFIGURED', 'An administrator account is already configured.');
  }
}
