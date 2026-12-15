import { Channel, ConsumeMessage } from 'amqplib';
import { startOrderStatusSubscriber } from '../../../../src/infrastructure/messaging/consumers/orderStatus.consumer';
import { OrderEventsService } from '../../../../src/infrastructure/services/orderEvents.service';

describe('startOrderStatusSubscriber', () => {
  it('subscribes to order.status.* and emits completed/cancelled events', async () => {
    let consumeHandler: ((msg: ConsumeMessage | null) => void) | undefined;

    const mockChannel = {
      assertQueue: jest.fn().mockResolvedValue({ queue: 'amq.gen-123' }),
      bindQueue: jest.fn().mockResolvedValue(undefined),
      consume: jest.fn().mockImplementation((_q, cb) => {
        consumeHandler = cb;
        return Promise.resolve({ consumerTag: 'tag-1' });
      }),
      ack: jest.fn(),
      nack: jest.fn(),
    } as unknown as Channel;

    const eventsService = new OrderEventsService();
    const listener = jest.fn();
    eventsService.subscribe('order-1', listener);

    await startOrderStatusSubscriber(mockChannel, eventsService);

    expect(mockChannel.assertQueue).toHaveBeenCalledWith('', { exclusive: true, autoDelete: true });
    expect(mockChannel.bindQueue).toHaveBeenCalledWith('amq.gen-123', 'store.events', 'order.status.*');

    // Completed event
    const completedMsg = {
      content: Buffer.from(
        JSON.stringify({
          eventId: 'evt-1',
          orderId: 'order-1',
          items: [{ productId: 'prod-1', quantity: 2 }],
          completedAt: '2026-01-01T00:00:00.000Z',
        }),
      ),
      fields: { routingKey: 'order.status.completed' },
    } as unknown as ConsumeMessage;

    consumeHandler?.(completedMsg);
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: 'order-1',
        items: [{ productId: 'prod-1', quantity: 2 }],
        status: 'completed',
      }),
    );
    expect(mockChannel.ack).toHaveBeenCalledWith(completedMsg);

    // Cancelled event
    const cancelledMsg = {
      content: Buffer.from(
        JSON.stringify({
          eventId: 'evt-2',
          orderId: 'order-1',
          items: [{ productId: 'prod-1', quantity: 2 }],
          reason: 'Declined',
          cancelledAt: '2026-01-01T00:00:05.000Z',
        }),
      ),
      fields: { routingKey: 'order.status.cancelled' },
    } as unknown as ConsumeMessage;

    consumeHandler?.(cancelledMsg);
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: 'order-1',
        items: [{ productId: 'prod-1', quantity: 2 }],
        status: 'cancelled',
        reason: 'Declined',
      }),
    );
    expect(mockChannel.ack).toHaveBeenCalledWith(cancelledMsg);

    // Invalid JSON -> nack
    const badMsg = {
      content: Buffer.from('not-json'),
      fields: { routingKey: 'order.status.completed' },
    } as unknown as ConsumeMessage;

    consumeHandler?.(badMsg);
    expect(mockChannel.nack).toHaveBeenCalledWith(badMsg, false, false);
  });
});
