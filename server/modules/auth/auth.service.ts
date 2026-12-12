import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { env } from '../../config/env.ts';
import { runInTransaction } from '../../db/database.ts';
import {
  AdminAlreadyClaimedError,
  EmailTakenError,
  InvalidCredentialsError,
} from '../../domain/errors.ts';
import type { Role, UserPublic } from '../../domain/types.ts';
import type { Clock } from '../../shared/clock.ts';
import type { PasswordHasher, TokenService } from '../../shared/security.ts';
import type { LoginInput, RegisterInput, SetupAdminInput } from './auth.schemas.ts';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
}

export interface AuthResult {
  user: UserPublic;
  token: string;
}

export class AuthService {
  private readonly db: DatabaseSync;
  private readonly hasher: PasswordHasher;
  private readonly tokenService: TokenService;
  private readonly clock: Clock;

  constructor(db: DatabaseSync, hasher: PasswordHasher, tokenService: TokenService, clock: Clock) {
    this.db = db;
    this.hasher = hasher;
    this.tokenService = tokenService;
    this.clock = clock;
  }

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = input.email.toLowerCase();
    const existing = this.db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      throw new EmailTakenError();
    }

    const passwordHash = await this.hasher.hash(input.password);
    const id = crypto.randomUUID();
    const now = this.clock.now().toISOString();

    try {
      this.db
        .prepare(
          `INSERT INTO users (id, name, email, password_hash, role, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'USER', ?, ?)`,
        )
        .run(id, input.name, email, passwordHash, now, now);
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes('UNIQUE constraint failed')) {
        throw new EmailTakenError();
      }
      throw err;
    }

    const user: UserPublic = {
      id,
      name: input.name,
      email,
      role: 'USER',
    };

    const token = this.tokenService.sign({ sub: user.id, role: user.role });
    return { user, token };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const email = input.email.toLowerCase();
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role FROM users WHERE email = ?')
      .get(email) as UserRow | undefined;

    if (!row) {
      throw new InvalidCredentialsError();
    }

    const matches = await this.hasher.compare(input.password, row.password_hash);
    if (!matches) {
      throw new InvalidCredentialsError();
    }

    const user: UserPublic = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
    };

    const token = this.tokenService.sign({ sub: user.id, role: user.role });
    return { user, token };
  }

  isAdminConfigured(): boolean {
    if (env.ADMIN_PASSWORD) {
      return true;
    }
    const row = this.db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'ADMIN'").get() as {
      cnt: number;
    };
    return row.cnt > 0;
  }

  async setupAdmin(input: SetupAdminInput): Promise<AuthResult> {
    if (env.ADMIN_PASSWORD) {
      throw new AdminAlreadyClaimedError();
    }

    const email = input.email.toLowerCase();
    const passwordHash = await this.hasher.hash(input.password);
    const id = crypto.randomUUID();
    const now = this.clock.now().toISOString();

    runInTransaction(this.db, () => {
      const adminCount = this.db
        .prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'ADMIN'")
        .get() as { cnt: number };

      if (adminCount.cnt > 0) {
        throw new AdminAlreadyClaimedError();
      }

      const existingEmail = this.db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existingEmail) {
        throw new EmailTakenError();
      }

      this.db
        .prepare(
          `INSERT INTO users (id, name, email, password_hash, role, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'ADMIN', ?, ?)`,
        )
        .run(id, input.name, email, passwordHash, now, now);
    });

    const user: UserPublic = {
      id,
      name: input.name,
      email,
      role: 'ADMIN',
    };

    const token = this.tokenService.sign({ sub: user.id, role: user.role });
    return { user, token };
  }

  getUserById(id: string): UserPublic | null {
    const row = this.db
      .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
      .get(id) as Omit<UserRow, 'password_hash'> | undefined;

    if (!row) {
      return null;
    }

    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
    };
  }
}
