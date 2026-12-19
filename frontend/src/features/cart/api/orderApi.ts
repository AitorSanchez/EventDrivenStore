// src/features/cart/api/orderApi.ts
// ─────────────────────────────────────────────────────────────────────────────
// Network adapter for the Cart feature: creates multi-item orders and listens
// to real-time order status updates via Server-Sent Events (SSE).
// Wire-format DTOs stay private to this file; callers only see domain types.
// ─────────────────────────────────────────────────────────────────────────────

import { httpClient } from '../../../shared/api/httpClient';
import { API_BASE_URL } from '../../../shared/config/apiBaseUrl';
import { CartItem, OrderOutcome, PlacedOrder } from '../domain/types';

interface OrderItemDto {
  productId: string;
  quantity: number;
}

interface CreateOrderRequestDto {
  items: OrderItemDto[];
  customerEmail: string;
}

interface CreateOrderResponseDto {
  message: string;
  orderId: string;
  status: string;
  eventId: string;
}

interface OrderStatusEventDto {
  eventId: string;
  orderId: string;
  items: OrderItemDto[];
  status: 'completed' | 'cancelled';
  reason?: string;
  timestamp: string;
}

export interface OrderEventHandlers {
  onUpdate: (outcome: OrderOutcome) => void;
  onError?: () => void;
}

export const orderApi = {
  async createOrder(items: CartItem[], customerEmail: string): Promise<PlacedOrder> {
    const request: CreateOrderRequestDto = {
      items: items.map((item) => ({ productId: item.product.id, quantity: item.quantity })),
      customerEmail,
    };

    const response = await httpClient.post<CreateOrderResponseDto>('/orders', request);

    return { orderId: response.orderId, message: response.message };
  },

  subscribeToOrderEvents(orderId: string, handlers: OrderEventHandlers): () => void {
    const source = new EventSource(`${API_BASE_URL}/orders/${orderId}/events`);

    source.addEventListener('order.status', (event: MessageEvent) => {
      try {
        const dto = JSON.parse(String(event.data)) as OrderStatusEventDto;
        handlers.onUpdate({ orderId: dto.orderId, status: dto.status, reason: dto.reason });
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
