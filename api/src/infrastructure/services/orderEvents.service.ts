// ─────────────────────────────────────────────────────────────────────────────
// Service: OrderEventsService
// In-memory pub/sub for real-time order status updates (used by SSE endpoint).
// Framework-free — holds no Express Request/Response references.
// ─────────────────────────────────────────────────────────────────────────────

import { OrderStatusUpdateEvent } from '../../types/events';

export type OrderStatusListener = (event: OrderStatusUpdateEvent) => void;

export class OrderEventsService {
  private readonly listeners = new Map<string, Set<OrderStatusListener>>();

  subscribe(orderId: string, listener: OrderStatusListener): () => void {
    let orderListeners = this.listeners.get(orderId);
    if (!orderListeners) {
      orderListeners = new Set<OrderStatusListener>();
      this.listeners.set(orderId, orderListeners);
    }
    orderListeners.add(listener);

    return (): void => {
      const current = this.listeners.get(orderId);
      if (!current) return;
      current.delete(listener);
      if (current.size === 0) {
        this.listeners.delete(orderId);
      }
    };
  }

  emit(event: OrderStatusUpdateEvent): void {
    const orderListeners = this.listeners.get(event.orderId);
    if (!orderListeners) return;

    for (const listener of Array.from(orderListeners)) {
      listener(event);
    }
  }

  listenerCount(orderId: string): number {
    return this.listeners.get(orderId)?.size ?? 0;
  }
}
