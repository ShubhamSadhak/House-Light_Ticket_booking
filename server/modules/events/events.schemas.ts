import { z } from 'zod';

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid event ID'),
});

const isoDateSchema = z
  .string()
  .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Must be a valid ISO 8601 date and time' })
  .transform((val) => new Date(val).toISOString());

// Date-only upper bounds are inclusive: 2027-03-15 includes the entire UTC day.
const dateToSchema = z
  .string()
  .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Must be a valid ISO 8601 date or date-time' })
  .transform((val) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      return `${val}T23:59:59.999Z`;
    }
    return new Date(val).toISOString();
  });

export const eventCodeSchema = z
  .string()
  .trim()
  .transform((val) => val.toUpperCase())
  .pipe(
    z
      .string()
      .regex(/^[A-Z0-9-]{3,20}$/, 'Event code must be 3–20 characters (A–Z, 0–9, hyphen)'),
  );

export const eventCategorySchema = z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'], {
  error: 'Category must be CONCERT, CONFERENCE, SPORTS, or THEATRE',
});

export const createEventSchema = z.object({
  code: eventCodeSchema,
  name: z
    .string()
    .trim()
    .min(2, 'Event name must be at least 2 characters')
    .max(120, 'Event name must be at most 120 characters'),
  venue: z
    .string()
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(120, 'Venue must be at most 120 characters'),
  category: eventCategorySchema,
  startsAt: isoDateSchema,
  priceCents: z
    .number({ error: 'Price must be an integer' })
    .int('Price must be a whole number in paise')
    .min(0, 'Price cannot be negative'),
  seatsAvailable: z
    .number({ error: 'Seats must be an integer' })
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative'),
});

export const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' },
);

export const searchEventsSchema = z
  .object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: eventCategorySchema.optional(),
    dateFrom: isoDateSchema.optional(),
    dateTo: dateToSchema.optional(),
    minPrice: z.coerce
      .number({ error: 'Minimum price must be a number' })
      .int('Minimum price must be a whole number')
      .min(0, 'Minimum price cannot be negative')
      .optional(),
    maxPrice: z.coerce
      .number({ error: 'Maximum price must be a number' })
      .int('Maximum price must be a whole number')
      .min(0, 'Maximum price cannot be negative')
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.dateFrom && data.dateTo && Date.parse(data.dateFrom) > Date.parse(data.dateTo)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dateFrom'],
        message: 'Start date must be on or before end date',
      });
    }
    if (data.minPrice !== undefined && data.maxPrice !== undefined && data.minPrice > data.maxPrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'Minimum price cannot exceed maximum price',
      });
    }
  });

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seat count must be a whole number' })
    .int('Seat count must be a whole number')
    .min(1, 'Seat count must be at least 1'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
