// ─────────────────────────────────────────────────────────────────────────────
// Shared event payload interfaces (DTOs) for RabbitMQ messages.
// Every message published to the broker must conform to one of these types.
// ─────────────────────────────────────────────────────────────────────────────

export interface OrderItem {
  productId: string;
  quantity: number;
}

export interface OrderCreatedEvent {
  eventId: string;         // UUID for idempotency checks in the Worker
  orderId: string;
  items: OrderItem[];
  customerEmail: string;
  reservedAt: string;      // ISO timestamp
}

export interface OrderCompletedEvent {
  eventId: string;
  orderId: string;
  items: OrderItem[];
  completedAt: string;
}

export interface OrderCancelledEvent {
  eventId: string;
  orderId: string;
  items: OrderItem[];      // Needed by worker to roll back reservation
  reason: string;
  cancelledAt: string;
}

export interface OrderStatusUpdateEvent {
  eventId: string;
  orderId: string;
  items: OrderItem[];
  status: 'completed' | 'cancelled';
  reason?: string;
  timestamp: string;
}
