// src/features/auth/domain/types.ts
// ─────────────────────────────────────────────────────────────────────────────
// Domain types for authentication and user sessions.
// ─────────────────────────────────────────────────────────────────────────────

export type UserRole = 'admin' | 'customer';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}
