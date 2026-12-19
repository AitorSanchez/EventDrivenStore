// src/features/auth/components/LoginPage.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Admin login form. Submits credentials to POST /auth/login; the backend sets
// an HttpOnly cookie that the browser attaches automatically to future requests.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import { NotificationBanner } from '../../../shared/components/NotificationBanner';
import { useNotification } from '../../../shared/hooks/useNotification';
import { useAuth } from '../context/AuthContext';

interface Props {
  onSuccess?: () => void;
}

export const LoginPage: React.FC<Props> = ({ onSuccess }) => {
  const { login } = useAuth();
  const { notification, showNotification, closeNotification } = useNotification();
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (submitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      showNotification('Email and password are required.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmedEmail, password);
      setPassword('');
      onSuccess?.();
    } catch (err: unknown) {
      showNotification(
        err instanceof Error ? err.message : 'Login failed. Please try again.',
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      {notification.visible && (
        <NotificationBanner
          message={notification.message}
          type={notification.type}
          onClose={closeNotification}
        />
      )}

      <form className="login-form" onSubmit={handleSubmit} noValidate>
        <h2>Admin Sign In</h2>
        <p className="login-subtitle">Sign in to manage product stock and catalog items.</p>

        <label className="form-label">
          Email
          <input
            type="email"
            placeholder="example@email.com"
            value={email}
            onChange={(e): void => setEmail(e.target.value)}
            required
          />
        </label>

        <label className="form-label">
          Password
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e): void => setPassword(e.target.value)}
            required
          />
        </label>

        <button type="submit" className="buy-button form-submit-button" disabled={submitting}>
          {submitting ? 'Signing In…' : 'Sign In'}
        </button>
      </form>
    </div>
  );
};
