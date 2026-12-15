import { randomUUID } from 'crypto';
import pino from 'pino';
import { OrderCreatedEvent } from '../types/events';
import { OrderEventPublisher } from '../events/orderStatus.publisher';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { ProcessedEvent } from '../models/ProcessedEvent';

const logger = pino({ name: 'order-created-handler' });

export interface PaymentProcessor {
  processPayment(event: OrderCreatedEvent): Promise<{ success: boolean; reason?: string }>;
}

export class DefaultPaymentProcessor implements PaymentProcessor {
  async processPayment(event: OrderCreatedEvent): Promise<{ success: boolean; reason?: string }> {
    // Deterministic simulation: emails containing 'fail' or 'decline' simulate payment failure
    if (event.customerEmail.includes('fail') || event.customerEmail.includes('decline')) {
      return { success: false, reason: 'Payment declined by issuer' };
    }
    return { success: true };
  }
}

export interface ProcessOrderResult {
  orderId: string;
  status: 'completed' | 'cancelled' | 'already_processed';
  reason?: string;
}

export class OrderCreatedHandler {
  constructor(
    private readonly paymentProcessor: PaymentProcessor = new DefaultPaymentProcessor(),
    private readonly eventPublisher?: OrderEventPublisher,
  ) {}

  async handle(event: OrderCreatedEvent): Promise<ProcessOrderResult> {
    const { eventId, orderId, items } = event;
    logger.info({ eventId, orderId, itemCount: items.length }, 'Handling order.created event');

    // ── Idempotency Check ───────────────────────────────────────────────────
    const alreadyProcessed = await ProcessedEvent.findOne({ eventId });
    if (alreadyProcessed) {
      logger.info({ eventId, orderId }, 'Event already processed. Skipping duplicate.');
      return { orderId, status: 'already_processed' };
    }

    const order = await Order.findById(orderId);
    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }

    if (order.status !== 'pending') {
      logger.warn({ orderId, status: order.status }, 'Order is no longer pending. Skipping.');
      await ProcessedEvent.create({ eventId, eventType: 'order.created' });
      return { orderId, status: 'already_processed' };
    }

    // ── Simulate Payment Processing ─────────────────────────────────────────
    const payment = await this.paymentProcessor.processPayment(event);

    if (payment.success) {
      // ── Success Path: Finalize Order ──────────────────────────────────────
      logger.info({ orderId }, 'Payment approved. Finalizing order.');

      // Clear the reserved stock for each item (already deducted from availableStock in API)
      for (const item of items) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { reservedStock: -item.quantity },
        });
      }

      // Mark order as completed
      await Order.findByIdAndUpdate(orderId, {
        $set: { status: 'completed' },
      });

      // Record processed event for idempotency
      await ProcessedEvent.create({ eventId, eventType: 'order.created' });

      this.eventPublisher?.publish('order.status.completed', {
        eventId: randomUUID(),
        orderId,
        items,
        completedAt: new Date().toISOString(),
      });

      logger.info({ orderId }, 'Order completed successfully');
      return { orderId, status: 'completed' };
    } else {
      // ── Failure Path: Saga Compensation (Rollback Reservation) ─────────────
      const reason = payment.reason ?? 'Payment processing failed';
      logger.warn({ orderId, reason }, 'Payment failed. Compensating reservation.');

      // Return reserved stock to available stock for each item
      for (const item of items) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: {
            reservedStock: -item.quantity,
            availableStock: item.quantity,
          },
        });
      }

      // Mark order as cancelled
      await Order.findByIdAndUpdate(orderId, {
        $set: { status: 'cancelled' },
      });

      // Record processed event for idempotency
      await ProcessedEvent.create({ eventId, eventType: 'order.created' });

      this.eventPublisher?.publish('order.status.cancelled', {
        eventId: randomUUID(),
        orderId,
        items,
        reason,
        cancelledAt: new Date().toISOString(),
      });

      logger.info({ orderId, reason }, 'Order compensated and marked as cancelled');
      return { orderId, status: 'cancelled', reason };
    }
  }
}
