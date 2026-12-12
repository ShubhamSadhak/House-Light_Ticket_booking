import { Router, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../../config/env.ts';
import { validateBody } from '../../middleware/validate.ts';
import type { TokenService } from '../../shared/security.ts';
import { loginSchema, registerSchema, setupAdminSchema } from './auth.schemas.ts';
import type { AuthService } from './auth.service.ts';

const COOKIE_NAME = 'hl_session';

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function setSessionCookie(res: Response, token: string): void {
  const isProdOrProxy = env.NODE_ENV === 'production' || Boolean(env.APP_URL);
  const attributes = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=3600',
  ];
  if (isProdOrProxy) {
    attributes.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    attributes.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attributes.join('; '));
}

function clearSessionCookie(res: Response): void {
  const isProdOrProxy = env.NODE_ENV === 'production' || Boolean(env.APP_URL);
  const attributes = [`${COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isProdOrProxy) {
    attributes.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    attributes.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attributes.join('; '));
}

export function createAuthRouter(authService: AuthService, tokenService: TokenService): Router {
  const router = Router();

  const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req: Request, res: Response) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Please try again in a minute.',
        },
      });
    },
  });

  router.get('/bootstrap-status', (_req, res) => {
    res.json({ adminConfigured: authService.isAdminConfigured() });
  });

  router.get('/session', (req, res) => {
    let token: string | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice('Bearer '.length).trim();
    } else {
      const cookies = parseCookies(req.headers.cookie);
      token = cookies[COOKIE_NAME];
    }

    if (!token) {
      res.json({ user: null, token: null });
      return;
    }

    try {
      const payload = tokenService.verify(token);
      const user = authService.getUserById(payload.sub);
      if (!user) {
        clearSessionCookie(res);
        res.json({ user: null, token: null });
        return;
      }
      res.json({ user, token });
    } catch {
      clearSessionCookie(res);
      res.json({ user: null, token: null });
    }
  });

  router.post('/register', authLimiter, validateBody(registerSchema), async (req, res, next) => {
    try {
      const result = await authService.register(req.body);
      setSessionCookie(res, result.token);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', authLimiter, validateBody(loginSchema), async (req, res, next) => {
    try {
      const result = await authService.login(req.body);
      setSessionCookie(res, result.token);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/setup-admin', authLimiter, validateBody(setupAdminSchema), async (req, res, next) => {
    try {
      const result = await authService.setupAdmin(req.body);
      setSessionCookie(res, result.token);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', (_req, res) => {
    clearSessionCookie(res);
    res.status(204).send();
  });

  return router;
}
