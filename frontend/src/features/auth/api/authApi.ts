// src/features/auth/api/authApi.ts
// ─────────────────────────────────────────────────────────────────────────────
// Network adapter for authentication endpoints.
// The JWT itself lives in an HttpOnly cookie managed by the browser; JS only
// sees the returned AuthUser object.
// ─────────────────────────────────────────────────────────────────────────────

import { httpClient } from '../../../shared/api/httpClient';
import { AuthUser } from '../domain/types';

interface AuthResponseDto {
  user: AuthUser;
}

export const authApi = {
  async login(email: string, password: string): Promise<AuthUser> {
    const response = await httpClient.post<AuthResponseDto>('/auth/login', { email, password });
    return response.user;
  },

  async logout(): Promise<void> {
    await httpClient.post<{ message: string }>('/auth/logout', {});
  },

  async me(): Promise<AuthUser | null> {
    try {
      const response = await httpClient.get<AuthResponseDto>('/auth/me');
      return response.user;
    } catch {
      return null;
    }
  },
};
