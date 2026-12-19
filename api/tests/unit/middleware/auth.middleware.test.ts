import { Request, Response, NextFunction } from 'express';
import { requireAuth, requireRole } from '../../../src/middleware/auth.middleware';
import { authService } from '../../../src/container';

jest.mock('../../../src/container', () => ({
  authService: {
    verifyToken: jest.fn(),
  },
}));

describe('auth.middleware', () => {
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    jest.clearAllMocks();
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  describe('requireAuth', () => {
    it('returns 401 when token cookie is missing', () => {
      const req = { cookies: {} } as Partial<Request>;

      requireAuth(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Authentication required',
        code: 'UNAUTHORIZED',
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 when token verification fails', () => {
      const req = { cookies: { token: 'bad-token' } } as Partial<Request>;
      (authService.verifyToken as jest.Mock).mockImplementation(() => {
        throw new Error('jwt malformed');
      });

      requireAuth(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Authentication required',
        code: 'UNAUTHORIZED',
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('attaches req.user and calls next when token is valid', () => {
      const payload = { sub: 'u1', email: 'admin@example.com', role: 'admin' as const };
      const req = { cookies: { token: 'valid-token' } } as Partial<Request>;
      (authService.verifyToken as jest.Mock).mockReturnValue(payload);

      requireAuth(req as Request, res as Response, next);

      expect(authService.verifyToken).toHaveBeenCalledWith('valid-token');
      expect(req.user).toEqual(payload);
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('requireRole', () => {
    it('returns 401 when req.user is missing', () => {
      const req = {} as Partial<Request>;

      requireRole('admin')(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Authentication required',
        code: 'UNAUTHORIZED',
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 403 when req.user role does not match', () => {
      const req = {
        user: { sub: 'u2', email: 'user@example.com', role: 'customer' },
      } as Partial<Request>;

      requireRole('admin')(req as Request, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Forbidden',
        code: 'FORBIDDEN',
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('calls next when req.user role matches', () => {
      const req = {
        user: { sub: 'u1', email: 'admin@example.com', role: 'admin' },
      } as Partial<Request>;

      requireRole('admin')(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
    });
  });
});
