// ─────────────────────────────────────────────────────────────────────────────
// Adapter: MongoOrderRepository
// Mongoose implementation of IOrderRepository port.
// All low-level MongoDB operations for orders are encapsulated here.
// ─────────────────────────────────────────────────────────────────────────────

import { Order } from '../models/Order';
import {
  IOrderRepository,
  OrderData,
  OrderViewData,
  OrderViewItem,
  CreatePendingOrderData,
} from '../../../ports/orderRepository.port';

interface PopulatedProductDoc {
  _id?: { toString(): string } | string;
  name: string;
  price: number;
}

export class MongoOrderRepository implements IOrderRepository {
  async createPending(data: CreatePendingOrderData): Promise<OrderData> {
    const doc = await new Order({
      items: data.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      })),
      customerEmail: data.customerEmail,
      status: 'pending',
      eventId: data.eventId,
    }).save();

    return {
      id: doc._id.toString(),
      items: doc.items.map((item) => ({
        productId: item.productId.toString(),
        quantity: item.quantity,
      })),
      customerEmail: doc.customerEmail,
      status: doc.status,
      eventId: doc.eventId,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }

  async findByIdPopulated(id: string): Promise<OrderViewData | null> {
    const doc = await Order.findById(id).populate('items.productId', 'name price');
    if (!doc) return null;

    const items: OrderViewItem[] = doc.items.map((item) => {
      const rawProduct = item.productId as unknown as
        | PopulatedProductDoc
        | { toString(): string }
        | null
        | undefined;

      if (rawProduct && typeof rawProduct === 'object' && 'name' in rawProduct) {
        const productId = rawProduct._id !== undefined ? rawProduct._id.toString() : '';
        return {
          productId,
          quantity: item.quantity,
          product: {
            name: rawProduct.name,
            price: rawProduct.price,
          },
        };
      }

      return {
        productId: rawProduct ? rawProduct.toString() : '',
        quantity: item.quantity,
      };
    });

    return {
      id: doc._id.toString(),
      items,
      customerEmail: doc.customerEmail,
      status: doc.status,
      eventId: doc.eventId,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
