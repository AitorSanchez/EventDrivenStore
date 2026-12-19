import jwt from 'jsonwebtoken';
import { AuthService, AuthTokenPayload } from '../../../src/infrastructure/services/auth.service';

describe('AuthService', () => {
  const service = new AuthService();
  const originalSecret = process.env.JWT_SECRET;
  const originalExpiresIn = process.env.JWT_EXPIRES_IN;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret-key';
    delete process.env.JWT_EXPIRES_IN;
  });

  afterAll(() => {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
    if (originalExpiresIn === undefined) {
      delete process.env.JWT_EXPIRES_IN;
    } else {
      process.env.JWT_EXPIRES_IN = originalExpiresIn;
    }
  });

  describe('hashPassword & verifyPassword', () => {
    it('hashes a password and verifies the matching plaintext', async () => {
      const hash = await service.hashPassword('s3cr3t!');
      expect(hash).not.toBe('s3cr3t!');
      await expect(service.verifyPassword('s3cr3t!', hash)).resolves.toBe(true);
    });

    it('returns false for a non-matching password', async () => {
      const hash = await service.hashPassword('s3cr3t!');
      await expect(service.verifyPassword('wrong-password', hash)).resolves.toBe(false);
    });
  });

  describe('signToken & verifyToken', () => {
    const payload: AuthTokenPayload = {
      sub: 'user-1',
      email: 'admin@example.com',
      role: 'admin',
    };

    it('signs and verifies a valid token', () => {
      const token = service.signToken(payload);
      expect(service.verifyToken(token)).toEqual(payload);
    });

    it('respects JWT_EXPIRES_IN env var when signing', () => {
      process.env.JWT_EXPIRES_IN = '1h';
      const token = service.signToken(payload);
      const decoded = jwt.decode(token) as { exp?: number; iat?: number };
      expect(decoded.exp).toBeDefined();
      expect(decoded.iat).toBeDefined();
      expect((decoded.exp ?? 0) - (decoded.iat ?? 0)).toBe(3600);
    });

    it('throws when JWT_SECRET is missing on signToken', () => {
      delete process.env.JWT_SECRET;
      expect(() => service.signToken(payload)).toThrow(
        'Missing required environment variable: JWT_SECRET'
      );
    });

    it('throws when JWT_SECRET is missing on verifyToken', () => {
      const token = service.signToken(payload);
      delete process.env.JWT_SECRET;
      expect(() => service.verifyToken(token)).toThrow(
        'Missing required environment variable: JWT_SECRET'
      );
    });

    it('throws on tampered or invalid token', () => {
      expect(() => service.verifyToken('invalid.token.value')).toThrow();
    });

    it('throws when token payload has invalid role or missing fields', () => {
      const badToken = jwt.sign(
        { sub: 'user-1', email: 'x@example.com', role: 'superadmin' },
        'test-secret-key'
      );
      expect(() => service.verifyToken(badToken)).toThrow('Invalid token payload');
    });
  });
});
