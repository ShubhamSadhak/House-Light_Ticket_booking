import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../domain/errors.ts';
import type { Role } from '../domain/types.ts';
import type { TokenService } from '../shared/security.ts';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: Role;
  };
}

export function createAuthenticateMiddleware(tokenService: TokenService) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new UnauthorizedError('Missing or invalid authorization token.'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedError('Missing or invalid authorization token.'));
      return;
    }

    try {
      const payload = tokenService.verify(token);
      req.user = {
        id: payload.sub,
        role: payload.role,
      };
      next();
    } catch {
      next(new UnauthorizedError('Your session expired. Please log in again.'));
    }
  };
}
