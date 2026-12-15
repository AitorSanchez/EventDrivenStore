import mongoose from 'mongoose';
import { Order } from '../../src/models/Order';

describe('Order Model (Worker)', () => {
  const validProductId = new mongoose.Types.ObjectId();

  it('validates a valid multi-item order', () => {
    const order = new Order({
      items: [{ productId: validProductId, quantity: 2 }],
      customerEmail: 'test@example.com',
      eventId: 'evt-123',
    });

    const err = order.validateSync();
    expect(err).toBeUndefined();
    expect(order.status).toBe('pending');
    expect(order.items).toHaveLength(1);
  });

  it('fails validation on missing required fields or empty items', () => {
    const order = new Order({});
    const err = order.validateSync();

    expect(err).toBeDefined();
    expect(err?.errors['items']).toBeDefined();
    expect(err?.errors['customerEmail']).toBeDefined();
    expect(err?.errors['eventId']).toBeDefined();
  });

  it('rejects invalid status', () => {
    const order = new Order({
      items: [{ productId: validProductId, quantity: 1 }],
      customerEmail: 'test@example.com',
      eventId: 'evt-123',
      status: 'invalid' as unknown as 'pending',
    });

    const err = order.validateSync();
    expect(err).toBeDefined();
    expect(err?.errors['status']).toBeDefined();
  });
});
