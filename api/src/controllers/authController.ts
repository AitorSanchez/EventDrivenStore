import { Request, Response } from 'express';
import { userRepo, authService } from '../container';
import { LoginDto } from '../types/schemas';

/**
 * POST /auth/login
 * Authenticates a user by email and password, sets an HttpOnly JWT cookie,
 * and returns the public user profile.
 */
export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as LoginDto;

  const user = await userRepo.findByEmail(email);
  if (!user) {
    res.status(401).json({
      error: 'Invalid email or password',
      code: 'INVALID_CREDENTIALS',
    });
    return;
  }

  const isValid = await authService.verifyPassword(password, user.passwordHash);
  if (!isValid) {
    res.status(401).json({
      error: 'Invalid email or password',
      code: 'INVALID_CREDENTIALS',
    });
    return;
  }

  const token = authService.signToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });

  res.status(200).json({
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
    },
  });
}

/**
 * POST /auth/logout
 * Clears the HttpOnly authentication cookie.
 */
export function logout(_req: Request, res: Response): void {
  res.clearCookie('token', { path: '/' });
  res.status(200).json({ message: 'Logged out' });
}

/**
 * GET /auth/me
 * Returns the currently authenticated user profile from `req.user`.
 */
export function me(req: Request, res: Response): void {
  if (!req.user) {
    res.status(401).json({
      error: 'Authentication required',
      code: 'UNAUTHORIZED',
    });
    return;
  }

  res.status(200).json({
    user: {
      id: req.user.sub,
      email: req.user.email,
      role: req.user.role,
    },
  });
}
