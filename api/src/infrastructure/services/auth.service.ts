// ─────────────────────────────────────────────────────────────────────────────
// Service: AuthService
// Handles password hashing/verification (bcryptjs) and JWT signing/verification.
// Reads JWT_SECRET and JWT_EXPIRES_IN dynamically from process.env so unit
// tests can configure or override them cleanly.
// ─────────────────────────────────────────────────────────────────────────────

import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { UserRole } from '../../ports/userRepository.port';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

const SALT_ROUNDS = 10;

function isValidRole(value: unknown): value is UserRole {
  return value === 'admin' || value === 'customer';
}

export class AuthService {
  private getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('Missing required environment variable: JWT_SECRET');
    }
    return secret;
  }

  private getJwtExpiresIn(): SignOptions['expiresIn'] {
    return (process.env.JWT_EXPIRES_IN ?? '7d') as SignOptions['expiresIn'];
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  signToken(payload: AuthTokenPayload): string {
    return jwt.sign(payload, this.getJwtSecret(), {
      expiresIn: this.getJwtExpiresIn(),
    });
  }

  verifyToken(token: string): AuthTokenPayload {
    const decoded = jwt.verify(token, this.getJwtSecret());

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.email !== 'string' ||
      !isValidRole(decoded.role)
    ) {
      throw new Error('Invalid token payload');
    }

    return {
      sub: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    };
  }
}
