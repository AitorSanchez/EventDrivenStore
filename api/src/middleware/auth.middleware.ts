import { Request, Response, NextFunction } from 'express';
import { authService } from '../container';
import { UserRole } from '../ports/userRepository.port';

/**
 * Verifies the JWT stored in the HttpOnly `token` cookie and attaches the
 * decoded payload to `req.user`.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.token as string | undefined;

  if (!token) {
    res.status(401).json({
      error: 'Authentication required',
      code: 'UNAUTHORIZED',
    });
    return;
  }

  try {
    req.user = authService.verifyToken(token);
    next();
  } catch {
    res.status(401).json({
      error: 'Authentication required',
      code: 'UNAUTHORIZED',
    });
  }
}

/**
 * Ensures the authenticated user holds the required role.
 * Must be placed after `requireAuth`.
 */
export function requireRole(
  role: UserRole
): (req: Request, res: Response, next: NextFunction) => void {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: 'Authentication required',
        code: 'UNAUTHORIZED',
      });
      return;
    }

    if (req.user.role !== role) {
      res.status(403).json({
        error: 'Forbidden',
        code: 'FORBIDDEN',
      });
      return;
    }

    next();
  };
}
