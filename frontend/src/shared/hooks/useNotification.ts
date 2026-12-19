// src/shared/hooks/useNotification.ts
// ─────────────────────────────────────────────────────────────────────────────
// Shared state for the page-level NotificationBanner.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useState } from 'react';
import { NotificationType } from '../components/NotificationBanner';

export interface NotificationState {
  message: string;
  type: NotificationType;
  visible: boolean;
}

export interface UseNotificationResult {
  notification: NotificationState;
  showNotification: (message: string, type: NotificationType) => void;
  closeNotification: () => void;
}

export const useNotification = (): UseNotificationResult => {
  const [notification, setNotification] = useState<NotificationState>({
    message: '',
    type: 'success',
    visible: false,
  });

  const showNotification = useCallback((message: string, type: NotificationType): void => {
    setNotification({ message, type, visible: true });
  }, []);

  const closeNotification = useCallback((): void => {
    setNotification((prev) => ({ ...prev, visible: false }));
  }, []);

  return { notification, showNotification, closeNotification };
};
