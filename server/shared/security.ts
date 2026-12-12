import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Role } from '../domain/types.ts';

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  compare(plain: string, hash: string): Promise<boolean>;
}

export class BcryptPasswordHasher implements PasswordHasher {
  private readonly cost: number;

  constructor(cost = 12) {
    this.cost = cost;
  }

  async hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.cost);
  }

  async compare(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}

export interface TokenPayload {
  sub: string;
  role: Role;
}

export interface TokenService {
  sign(payload: TokenPayload): string;
  verify(token: string): TokenPayload;
}

export class JwtTokenService implements TokenService {
  private readonly secret: string;
  private readonly expiresIn: string;

  constructor(secret: string, expiresIn = '1h') {
    this.secret = secret;
    this.expiresIn = expiresIn;
  }

  sign(payload: TokenPayload): string {
    return jwt.sign(payload, this.secret, {
      algorithm: 'HS256',
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  verify(token: string): TokenPayload {
    const decoded = jwt.verify(token, this.secret, {
      algorithms: ['HS256'],
    }) as jwt.JwtPayload;

    if (!decoded || typeof decoded.sub !== 'string' || (decoded.role !== 'USER' && decoded.role !== 'ADMIN')) {
      throw new Error('Invalid token payload');
    }

    return {
      sub: decoded.sub,
      role: decoded.role,
    };
  }
}
