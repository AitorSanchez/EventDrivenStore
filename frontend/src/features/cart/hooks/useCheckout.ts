// src/features/cart/hooks/useCheckout.ts
// ─────────────────────────────────────────────────────────────────────────────
// Application logic for placing an order from the current cart:
// validates the email, creates the order, clears the cart, and follows the
// order's final outcome (completed / cancelled) through Server-Sent Events.
// The UI only provides a `notify` callback and calls `checkout(email)`.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from 'react';
import { NotificationType } from '../../../shared/components/NotificationBanner';
import { orderApi } from '../api/orderApi';
import { useCart } from '../context/CartContext';
import { OrderOutcome } from '../domain/types';

export type NotifyFn = (message: string, type: NotificationType) => void;

export interface UseCheckoutResult {
  submitting: boolean;
  /** Resolves to `true` when the order was accepted by the backend. */
  checkout: (email: string) => Promise<boolean>;
}

function describeOutcome(outcome: OrderOutcome): { message: string; type: NotificationType } {
  if (outcome.status === 'completed') {
    return {
      message: `Order ${outcome.orderId} confirmed! Payment succeeded.`,
      type: 'success',
    };
  }

  const reason = outcome.reason ? `: ${outcome.reason}` : '';
  return {
    message: `Order ${outcome.orderId} cancelled${reason}. Stock restored.`,
    type: 'error',
  };
}

export const useCheckout = (notify: NotifyFn): UseCheckoutResult => {
  const { items, clearCart } = useCart();
  const [submitting, setSubmitting] = useState<boolean>(false);
  const inFlightRef = useRef<boolean>(false);
  const subscriptionsRef = useRef<Set<() => void>>(new Set());

  // Close any open SSE connection when the consumer unmounts.
  useEffect(() => {
    const subscriptions = subscriptionsRef.current;
    return (): void => {
      subscriptions.forEach((unsubscribe) => unsubscribe());
      subscriptions.clear();
    };
  }, []);

  const checkout = useCallback(
    async (email: string): Promise<boolean> => {
      if (items.length === 0 || inFlightRef.current) return false;

      const trimmedEmail = email.trim();
      if (!trimmedEmail) {
        notify('Email is required.', 'error');
        return false;
      }

      inFlightRef.current = true;
      setSubmitting(true);
      try {
        const placed = await orderApi.createOrder(items, trimmedEmail);
        clearCart();
        notify(`Order placed! ID: ${placed.orderId}. ${placed.message}`, 'success');

        const subscriptions = subscriptionsRef.current;
        const unsubscribe = orderApi.subscribeToOrderEvents(placed.orderId, {
          onUpdate: (outcome: OrderOutcome): void => {
            subscriptions.delete(unsubscribe);
            const { message, type } = describeOutcome(outcome);
            notify(message, type);
          },
          onError: (): void => {
            subscriptions.delete(unsubscribe);
          },
        });
        subscriptions.add(unsubscribe);

        return true;
      } catch (err: unknown) {
        notify(
          err instanceof Error ? err.message : 'Failed to place order. Please try again later.',
          'error',
        );
        return false;
      } finally {
        inFlightRef.current = false;
        setSubmitting(false);
      }
    },
    [items, clearCart, notify],
  );

  return { submitting, checkout };
};
