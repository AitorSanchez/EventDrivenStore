// src/shared/components/NotificationBanner.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Simple notification banner that appears in the top‑right corner.
// It supports "success" and "error" types and auto‑dismisses after a timeout.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect } from 'react';

export type NotificationType = 'success' | 'error';

interface Props {
  message: string;
  type: NotificationType;
  onClose: () => void;
  /** Time in ms before auto‑close (default 5000) */
  autoHideDuration?: number;
}

export const NotificationBanner: React.FC<Props> = ({
  message,
  type,
  onClose,
  autoHideDuration = 5000,
}) => {
  useEffect(() => {
    const timer = setTimeout(onClose, autoHideDuration);
    return () => clearTimeout(timer);
  }, [onClose, autoHideDuration]);

  return (
    <div className={`notification-banner notification-${type}`}>
      <span>{message}</span>
      <button className="notification-close" onClick={onClose} aria-label="Close">
        ×
      </button>
    </div>
  );
};
