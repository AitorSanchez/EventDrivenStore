import { OrderEventsService } from '../../../src/infrastructure/services/orderEvents.service';
import { OrderStatusUpdateEvent } from '../../../src/types/events';

describe('OrderEventsService', () => {
  it('notifies subscribers for matching orderId and stops after unsubscribe', () => {
    const service = new OrderEventsService();
    const listener1 = jest.fn();
    const listener2 = jest.fn();

    const unsub1 = service.subscribe('order-1', listener1);
    service.subscribe('order-2', listener2);

    expect(service.listenerCount('order-1')).toBe(1);

    const event: OrderStatusUpdateEvent = {
      eventId: 'evt-1',
      orderId: 'order-1',
      items: [{ productId: 'prod-1', quantity: 2 }],
      status: 'completed',
      timestamp: '2026-01-01T00:00:00.000Z',
    };

    service.emit(event);
    expect(listener1).toHaveBeenCalledWith(event);
    expect(listener2).not.toHaveBeenCalled();

    unsub1();
    expect(service.listenerCount('order-1')).toBe(0);

    service.emit(event);
    expect(listener1).toHaveBeenCalledTimes(1);
  });
});
