// ─────────────────────────────────────────────────────────────────────────────
// Event DTOs and Zod Validation Schemas for Worker Service
// ─────────────────────────────────────────────────────────────────────────────

import { z } from 'zod';

export const OrderItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
});

export type OrderItem = z.infer<typeof OrderItemSchema>;

export const OrderCreatedEventSchema = z.object({
  eventId: z.string().uuid(),
  orderId: z.string().min(1),
  items: z.array(OrderItemSchema).min(1),
  customerEmail: z.string().email(),
  reservedAt: z.string().datetime(),
});

export type OrderCreatedEvent = z.infer<typeof OrderCreatedEventSchema>;

export interface OrderCompletedEvent {
  eventId: string;
  orderId: string;
  items: OrderItem[];
  completedAt: string;
}

export interface OrderCancelledEvent {
  eventId: string;
  orderId: string;
  items: OrderItem[];
  reason: string;
  cancelledAt: string;
}
