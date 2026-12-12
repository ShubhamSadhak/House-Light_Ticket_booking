import type { NextFunction, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../domain/errors.ts';
import type { Role } from '../domain/types.ts';
import type { AuthenticatedRequest } from './authenticate.ts';

export function requireRole(role: Role) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required.'));
      return;
    }
    if (req.user.role !== role) {
      next(new ForbiddenError("You don't have access to that resource."));
      return;
    }
    next();
  };
}
