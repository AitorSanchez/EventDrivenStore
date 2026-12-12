// src/features/catalog/api/orderApi.ts
// ─────────────────────────────────────────────────────────────────────────────
// API adapter for creating orders and subscribing to real-time order status
// updates via Server-Sent Events (SSE).
// ─────────────────────────────────────────────────────────────────────────────

import { httpClient } from '../../../shared/api/httpClient';
import { getEnv } from '../../../shared/config/env';

export interface CreateOrderPayload {
  productId: string;
  quantity: number;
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
  productId: string;
  quantity: number;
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
    // POST to /orders (order routes defined in the backend)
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
