import { z } from 'zod';

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Invalid booking ID'),
});

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: 'Ticket count must be a whole number' })
    .int('Ticket count must be a whole number')
    .min(1, 'Ticket count must be at least 1'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
