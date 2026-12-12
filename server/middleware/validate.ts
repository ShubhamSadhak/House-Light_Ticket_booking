import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { ValidationError } from '../domain/errors.ts';
import type { ErrorDetail } from '../domain/types.ts';

export function validateBody<T extends ZodTypeAny>(schema: T, errorCode = 'VALIDATION_ERROR') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details: ErrorDetail[] = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        issue: issue.message,
      }));
      const firstMsg = details[0]?.issue ?? 'Invalid request body';
      next(new ValidationError(firstMsg, details, errorCode));
      return;
    }
    req.body = result.data;
    next();
  };
}

export function validateParams<T extends ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      const details: ErrorDetail[] = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        issue: issue.message,
      }));
      next(new ValidationError('Invalid URL parameter.', details));
      return;
    }
    next();
  };
}

export function validateQuery<T extends ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const details: ErrorDetail[] = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        issue: issue.message,
      }));
      const firstMsg = details[0]?.issue ?? 'Invalid query parameters.';
      next(new ValidationError(firstMsg, details));
      return;
    }
    (req as Request & { validatedQuery: unknown }).validatedQuery = result.data;
    next();
  };
}
