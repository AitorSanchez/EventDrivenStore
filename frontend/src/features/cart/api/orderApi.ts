// src/features/cart/api/orderApi.ts
// ─────────────────────────────────────────────────────────────────────────────
// API adapter for creating multi-item orders and subscribing to real-time order
// status updates via Server-Sent Events (SSE).
// ─────────────────────────────────────────────────────────────────────────────

import { httpClient } from '../../../shared/api/httpClient';
import { getEnv } from '../../../shared/config/env';

export interface OrderItemPayload {
  productId: string;
  quantity: number;
}

export interface CreateOrderPayload {
  items: OrderItemPayload[];
  customerEmail: string;
}

export interface CreateOrderResponse {
  message: string;
  orderId: string;
  status: string;
  eventId: string;
}

export interface OrderStatusUpdate {
  eventId: string;
  orderId: string;
  items: OrderItemPayload[];
  status: 'completed' | 'cancelled';
  reason?: string;
  timestamp: string;
}

export interface OrderEventHandlers {
  onUpdate: (event: OrderStatusUpdate) => void;
  onError?: () => void;
}

export const orderApi = {
  async createOrder(payload: CreateOrderPayload): Promise<CreateOrderResponse> {
    return httpClient.post<CreateOrderResponse>('/orders', payload);
  },

  subscribeToOrderEvents(orderId: string, handlers: OrderEventHandlers): () => void {
    const apiBase = getEnv('VITE_API_URL', 'http://localhost:3000');
    const source = new EventSource(`${apiBase}/orders/${orderId}/events`);

    source.addEventListener('order.status', (event: MessageEvent) => {
      try {
        const parsed = JSON.parse(String(event.data)) as OrderStatusUpdate;
        handlers.onUpdate(parsed);
      } catch {
        handlers.onError?.();
      } finally {
        source.close();
      }
    });

    source.onerror = (): void => {
      source.close();
      handlers.onError?.();
    };

    return (): void => {
      source.close();
    };
  },
};
