// src/shared/api/httpClient.ts
// ─────────────────────────────────────────────────────────────────────────────
// Global HTTP client configuration.
// All feature-level API adapters should import and use this client instead of
// calling fetch() directly, so that base URL, credentials, headers, and error
// handling are centralised in a single place.
// ─────────────────────────────────────────────────────────────────────────────
import { API_BASE_URL } from '../config/apiBaseUrl';

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string; message?: string };
    if (data.error) return data.error;
    if (data.message) return data.message;
  } catch {
    // response body was not JSON – keep the default message
  }
  return fallback;
}

/**
 * Thin wrapper around the native `fetch` API.
 * Adds the base URL, cookies (`credentials: 'include'`), default headers,
 * and standard error handling.
 */
export const httpClient = {
  async get<T>(path: string): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`GET ${path} failed: ${response.status}`);
    }

    return response.json() as Promise<T>;
  },

  async post<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorMessage = await parseErrorMessage(
        response,
        `POST ${path} failed: ${response.status}`,
      );
      throw new Error(errorMessage);
    }

    return response.json() as Promise<T>;
  },

  async put<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorMessage = await parseErrorMessage(
        response,
        `PUT ${path} failed: ${response.status}`,
      );
      throw new Error(errorMessage);
    }

    return response.json() as Promise<T>;
  },
};
