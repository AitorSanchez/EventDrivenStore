// ─────────────────────────────────────────────────────────────────────────────
// Adapter: OrderStatusSubscriber
// Consumes order.status.completed / order.status.cancelled events from RabbitMQ
// on an exclusive auto-delete queue and forwards them to OrderEventsService.
// ─────────────────────────────────────────────────────────────────────────────

import { Channel, ConsumeMessage } from 'amqplib';
import pino from 'pino';
import { OrderEventsService } from '../../services/orderEvents.service';
import {
  OrderCancelledEvent,
  OrderCompletedEvent,
  OrderItem,
  OrderStatusUpdateEvent,
} from '../../../types/events';

const logger = pino({ name: 'order-status-subscriber' });

function isValidItems(items: unknown): items is OrderItem[] {
  return (
    Array.isArray(items) &&
    items.length > 0 &&
    items.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as OrderItem).productId === 'string' &&
        (item as OrderItem).productId.length > 0 &&
        typeof (item as OrderItem).quantity === 'number',
    )
  );
}

function parseStatusEvent(routingKey: string, payload: unknown): OrderStatusUpdateEvent | null {
  if (typeof payload !== 'object' || payload === null) return null;

  if (routingKey === 'order.status.completed') {
    const data = payload as Partial<OrderCompletedEvent>;
    if (!data.eventId || !data.orderId || !isValidItems(data.items)) {
      return null;
    }
    return {
      eventId: data.eventId,
      orderId: data.orderId,
      items: data.items,
      status: 'completed',
      timestamp: data.completedAt ?? new Date().toISOString(),
    };
  }

  if (routingKey === 'order.status.cancelled') {
    const data = payload as Partial<OrderCancelledEvent>;
    if (!data.eventId || !data.orderId || !isValidItems(data.items)) {
      return null;
    }
    return {
      eventId: data.eventId,
      orderId: data.orderId,
      items: data.items,
      status: 'cancelled',
      reason: data.reason,
      timestamp: data.cancelledAt ?? new Date().toISOString(),
    };
  }

  return null;
}

export async function startOrderStatusSubscriber(
  channel: Channel,
  eventsService: OrderEventsService,
): Promise<void> {
  const exchange = process.env.RABBITMQ_EXCHANGE ?? 'store.events';
  const { queue } = await channel.assertQueue('', { exclusive: true, autoDelete: true });
  await channel.bindQueue(queue, exchange, 'order.status.*');

  await channel.consume(
    queue,
    (msg: ConsumeMessage | null) => {
      if (!msg) return;

      try {
        const parsed: unknown = JSON.parse(msg.content.toString());
        const event = parseStatusEvent(msg.fields.routingKey, parsed);
        if (!event) {
          logger.warn({ routingKey: msg.fields.routingKey }, 'Ignoring unrecognized order status message');
          channel.nack(msg, false, false);
          return;
        }

        eventsService.emit(event);
        channel.ack(msg);
      } catch (err) {
        logger.error({ err }, 'Failed to process order status message');
        channel.nack(msg, false, false);
      }
    },
    { noAck: false },
  );

  logger.info({ exchange, queue }, 'Order status SSE subscriber started');
}
