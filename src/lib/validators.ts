import { z } from 'zod';

export const registerFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name must be at most 80 characters'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must be at most 72 characters')
      .regex(/[A-Za-z]/, 'Password needs at least one letter')
      .regex(/[0-9]/, 'Password needs at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const loginFormSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const eventFormSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(
      z
        .string()
        .regex(/^[A-Z0-9-]{3,20}$/, 'Code must be 3–20 characters (A–Z, 0–9, hyphen)'),
    ),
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
  category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']),
  date: z.string().min(1, 'Date is required'),
  time: z.string().min(1, 'Time is required'),
  priceRupees: z
    .string()
    .refine((val) => val.trim() !== '' && !Number.isNaN(Number(val)) && Number(val) >= 0, {
      message: 'Enter a valid non-negative ticket price',
    }),
  seatsAvailable: z
    .string()
    .refine(
      (val) => {
        if (val.trim() === '') return false;
        const n = Number(val);
        return Number.isInteger(n) && n >= 0;
      },
      { message: 'Enter a whole number of 0 or more seats' },
    ),
});

export type RegisterFormValues = z.infer<typeof registerFormSchema>;
export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type EventFormValues = z.infer<typeof eventFormSchema>;

export function getPasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3;
  label: string;
} {
  if (!password) return { score: 0, label: 'Enter at least 8 characters' };
  let points = 0;
  if (password.length >= 8) points += 1;
  if (/[A-Za-z]/.test(password) && /[0-9]/.test(password)) points += 1;
  if (password.length >= 12 || /[^A-Za-z0-9]/.test(password)) points += 1;

  if (points <= 1) return { score: 1, label: 'Weak — add letters & numbers' };
  if (points === 2) return { score: 2, label: 'Good — meets requirements' };
  return { score: 3, label: 'Strong password' };
}
