import { AuthTokenPayload } from '../infrastructure/services/auth.service';

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

export {};
