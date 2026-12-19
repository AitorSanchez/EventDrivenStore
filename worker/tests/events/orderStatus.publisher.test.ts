import { Channel } from 'amqplib';
import { RabbitMqOrderEventPublisher } from '../../src/events/orderStatus.publisher';

describe('RabbitMqOrderEventPublisher', () => {
  it('publishes order status events as persistent JSON messages', () => {
    const mockPublish = jest.fn();
    const mockChannel = { publish: mockPublish } as unknown as Channel;
    const publisher = new RabbitMqOrderEventPublisher(mockChannel);

    const payload = {
      eventId: 'evt-1',
      orderId: 'order-1',
      items: [{ productId: 'prod-1', quantity: 2 }],
      completedAt: '2026-12-19T00:00:00.000Z',
    };

    publisher.publish('order.status.completed', payload);

    expect(mockPublish).toHaveBeenCalledWith(
      'store.events',
      'order.status.completed',
      Buffer.from(JSON.stringify(payload)),
      { persistent: true, contentType: 'application/json' },
    );
  });
});
