// ─────────────────────────────────────────────────────────────────────────────
// Event Publisher: RabbitMqOrderEventPublisher
// Publishes order.status.completed and order.status.cancelled events to RabbitMQ.
// ─────────────────────────────────────────────────────────────────────────────

import { Channel } from 'amqplib';
import pino from 'pino';
import { OrderCancelledEvent, OrderCompletedEvent } from '../types/events';

const logger = pino({ name: 'order-status-publisher' });

export type OrderStatusPayload = OrderCompletedEvent | OrderCancelledEvent;

export interface OrderEventPublisher {
  publish(routingKey: string, payload: OrderStatusPayload): void;
}

export class RabbitMqOrderEventPublisher implements OrderEventPublisher {
  constructor(private readonly channel: Channel) {}

  publish(routingKey: string, payload: OrderStatusPayload): void {
    const exchange = process.env.RABBITMQ_EXCHANGE ?? 'store.events';
    const content = Buffer.from(JSON.stringify(payload));
    this.channel.publish(exchange, routingKey, content, {
      persistent: true,
      contentType: 'application/json',
    });
    logger.info({ routingKey, orderId: payload.orderId }, 'Order status event published');
  }
}
