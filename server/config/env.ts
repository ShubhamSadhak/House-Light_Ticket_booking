import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  JWT_SECRET: z.string().min(16).optional().or(z.literal('')),
  JWT_EXPIRES_IN: z.string().default('1h'),
  ADMIN_EMAIL: z.string().email().optional().or(z.literal('')),
  ADMIN_PASSWORD: z.string().min(8).optional().or(z.literal('')),
  SQLITE_DB_PATH: z.string().default('data/events.db'),
  CORS_ORIGIN: z.string().optional().or(z.literal('')),
  APP_URL: z.string().optional().or(z.literal('')),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

const fallbackSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  ...parsed.data,
  JWT_SECRET:
    parsed.data.JWT_SECRET && parsed.data.JWT_SECRET.length >= 16
      ? parsed.data.JWT_SECRET
      : fallbackSecret,
};
