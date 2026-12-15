// ─────────────────────────────────────────────────────────────────────────────
// Command Handler: CreateOrderHandler
// Orchestrates the Early Reservation Pattern using injected ports.
// Pure business logic — no Mongoose, no RabbitMQ imports.
// ─────────────────────────────────────────────────────────────────────────────

import { randomUUID } from 'crypto';
import { CreateOrderCommand } from './createOrder.command';
import { IProductRepository } from '../../ports/productRepository.port';
import { IOrderRepository, OrderData, OrderItem } from '../../ports/orderRepository.port';
import { IEventPublisher } from '../../ports/eventPublisher.port';
import { NotFoundError, InsufficientStockError } from '../../domain/errors';
import { OrderCreatedEvent } from '../../types/events';
import { CommandHandler } from '../bus/commandBus';

export interface CreateOrderResult {
  order: OrderData;
  eventId: string;
}

function mergeOrderItems(items: OrderItem[]): OrderItem[] {
  const merged = new Map<string, number>();
  for (const item of items) {
    merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
  }
  return Array.from(merged.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

export class CreateOrderHandler implements CommandHandler<CreateOrderCommand, CreateOrderResult> {
  constructor(
    private readonly productRepo: IProductRepository,
    private readonly orderRepo: IOrderRepository,
    private readonly publisher: IEventPublisher,
  ) { }

  /**
   * Early Reservation Pattern (Multi-Item):
   * 1. Merge duplicate productId entries so stock reservation is accurate.
   * 2. Atomically reserve stock for each item via the product repository port.
   * 3. If any item fails, roll back previously reserved items and throw reason.
   * 4. Create the Order document in 'pending' status.
   * 5. Publish 'order.created' event via the event publisher port.
   * 6. Return the order and eventId — Worker will finalise or compensate async.
   */
  async execute(command: CreateOrderCommand): Promise<CreateOrderResult> {
    // ── Step 1: Merge duplicate productId entries ─────────────────────────
    const mergedItems = mergeOrderItems(command.items);
    const reservedSoFar: OrderItem[] = [];

    // ── Step 2 & 3: Atomic stock reservation with rollback on failure ─────
    for (const item of mergedItems) {
      const reserved = await this.productRepo.reserveStock(item.productId, item.quantity);

      if (!reserved) {
        for (const r of reservedSoFar) {
          await this.productRepo.releaseReservation(r.productId, r.quantity);
        }

        const product = await this.productRepo.findById(item.productId);
        if (!product) {
          throw new NotFoundError('Product', item.productId);
        }
        throw new InsufficientStockError(item.quantity, product.availableStock);
      }

      reservedSoFar.push(item);
    }

    // ── Step 4: Create Order in 'pending' status ──────────────────────────
    const eventId = randomUUID();
    const order = await this.orderRepo.createPending({
      items: mergedItems,
      customerEmail: command.customerEmail,
      eventId,
    });

    // ── Step 5: Publish event ─────────────────────────────────────────────
    const event: OrderCreatedEvent = {
      eventId,
      orderId: order.id,
      items: mergedItems,
      customerEmail: command.customerEmail,
      reservedAt: new Date().toISOString(),
    };
    this.publisher.publish('order.created', event as unknown as Record<string, unknown>);

    return { order, eventId };
  }
}
