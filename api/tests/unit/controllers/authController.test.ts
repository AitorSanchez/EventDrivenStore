import { Request, Response } from 'express';
import { login, logout, me } from '../../../src/controllers/authController';
import { userRepo, authService } from '../../../src/container';

jest.mock('../../../src/container', () => ({
  userRepo: {
    findByEmail: jest.fn(),
  },
  authService: {
    verifyPassword: jest.fn(),
    signToken: jest.fn(),
  },
}));

describe('authController', () => {
  let res: Partial<Response>;

  beforeEach(() => {
    jest.clearAllMocks();
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      cookie: jest.fn().mockReturnThis(),
      clearCookie: jest.fn().mockReturnThis(),
    };
  });

  describe('login', () => {
    it('returns 401 when user is not found', async () => {
      const req = { body: { email: 'missing@example.com', password: 'pw' } } as Partial<Request>;
      (userRepo.findByEmail as jest.Mock).mockResolvedValue(null);

      await login(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS',
      });
    });

    it('returns 401 when password does not match', async () => {
      const req = { body: { email: 'admin@example.com', password: 'wrong' } } as Partial<Request>;
      (userRepo.findByEmail as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'admin@example.com',
        passwordHash: 'hashed',
        role: 'admin',
      });
      (authService.verifyPassword as jest.Mock).mockResolvedValue(false);

      await login(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS',
      });
    });

    it('sets HttpOnly cookie and returns user on valid credentials', async () => {
      const req = { body: { email: 'admin@example.com', password: 'secret' } } as Partial<Request>;
      (userRepo.findByEmail as jest.Mock).mockResolvedValue({
        id: 'u1',
        email: 'admin@example.com',
        passwordHash: 'hashed',
        role: 'admin',
      });
      (authService.verifyPassword as jest.Mock).mockResolvedValue(true);
      (authService.signToken as jest.Mock).mockReturnValue('signed-jwt');

      await login(req as Request, res as Response);

      expect(authService.signToken).toHaveBeenCalledWith({
        sub: 'u1',
        email: 'admin@example.com',
        role: 'admin',
      });
      expect(res.cookie).toHaveBeenCalledWith('token', 'signed-jwt', {
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        path: '/',
      });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        user: {
          id: 'u1',
          email: 'admin@example.com',
          role: 'admin',
        },
      });
    });
  });

  describe('logout', () => {
    it('clears cookie and returns Logged out message', () => {
      logout({} as Request, res as Response);

      expect(res.clearCookie).toHaveBeenCalledWith('token', { path: '/' });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ message: 'Logged out' });
    });
  });

  describe('me', () => {
    it('returns 401 when req.user is missing', () => {
      me({} as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Authentication required',
        code: 'UNAUTHORIZED',
      });
    });

    it('returns 200 with user profile when req.user is present', () => {
      const req = {
        user: { sub: 'u1', email: 'admin@example.com', role: 'admin' },
      } as Partial<Request>;

      me(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        user: {
          id: 'u1',
          email: 'admin@example.com',
          role: 'admin',
        },
      });
    });
  });
});
