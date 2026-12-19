// src/shared/config/apiBaseUrl.ts
// ─────────────────────────────────────────────────────────────────────────────
// Single source of truth for the backend API base URL.
// ─────────────────────────────────────────────────────────────────────────────

import { getEnv } from './env';

export const API_BASE_URL = getEnv('VITE_API_URL', 'http://localhost:3000');
