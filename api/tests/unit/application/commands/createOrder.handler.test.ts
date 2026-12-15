import { CreateOrderHandler } from '../../../../src/application/commands/createOrder.handler';
import { CreateOrderCommand } from '../../../../src/application/commands/createOrder.command';
import { IProductRepository } from '../../../../src/ports/productRepository.port';
import { IOrderRepository } from '../../../../src/ports/orderRepository.port';
import { IEventPublisher } from '../../../../src/ports/eventPublisher.port';
import { NotFoundError, InsufficientStockError } from '../../../../src/domain/errors';

describe('CreateOrderHandler', () => {
  let mockProductRepo: jest.Mocked<IProductRepository>;
  let mockOrderRepo: jest.Mocked<IOrderRepository>;
  let mockPublisher: jest.Mocked<IEventPublisher>;
  let handler: CreateOrderHandler;

  beforeEach(() => {
    mockProductRepo = {
      findById: jest.fn(),
      reserveStock: jest.fn(),
      releaseReservation: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };
    mockOrderRepo = {
      createPending: jest.fn(),
      findByIdPopulated: jest.fn(),
    };
    mockPublisher = {
      publish: jest.fn(),
    };
    handler = new CreateOrderHandler(mockProductRepo, mockOrderRepo, mockPublisher);
  });

  const command = new CreateOrderCommand(
    [
      { productId: 'prod-1', quantity: 2 },
      { productId: 'prod-2', quantity: 1 },
    ],
    'customer@example.com',
  );

  it('reserves stock for all items, creates pending order, and publishes event on success', async () => {
    mockProductRepo.reserveStock.mockResolvedValue(true);
    const mockOrder = {
      id: 'order-123',
      items: [
        { productId: 'prod-1', quantity: 2 },
        { productId: 'prod-2', quantity: 1 },
      ],
      customerEmail: 'customer@example.com',
      status: 'pending' as const,
      eventId: 'evt-123',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockOrderRepo.createPending.mockResolvedValue(mockOrder);

    const result = await handler.execute(command);

    expect(mockProductRepo.reserveStock).toHaveBeenNthCalledWith(1, 'prod-1', 2);
    expect(mockProductRepo.reserveStock).toHaveBeenNthCalledWith(2, 'prod-2', 1);
    expect(mockProductRepo.releaseReservation).not.toHaveBeenCalled();
    expect(mockOrderRepo.createPending).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [
          { productId: 'prod-1', quantity: 2 },
          { productId: 'prod-2', quantity: 1 },
        ],
        customerEmail: 'customer@example.com',
      })
    );
    expect(mockPublisher.publish).toHaveBeenCalledWith(
      'order.created',
      expect.objectContaining({
        orderId: 'order-123',
        items: [
          { productId: 'prod-1', quantity: 2 },
          { productId: 'prod-2', quantity: 1 },
        ],
        customerEmail: 'customer@example.com',
      })
    );
    expect(result.order).toEqual(mockOrder);
    expect(typeof result.eventId).toBe('string');
  });

  it('merges duplicate productId entries before reserving stock', async () => {
    mockProductRepo.reserveStock.mockResolvedValue(true);
    const mergedItems = [{ productId: 'prod-1', quantity: 5 }];
    mockOrderRepo.createPending.mockResolvedValue({
      id: 'order-merged',
      items: mergedItems,
      customerEmail: 'customer@example.com',
      status: 'pending',
      eventId: 'evt-merged',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const dupCommand = new CreateOrderCommand(
      [
        { productId: 'prod-1', quantity: 2 },
        { productId: 'prod-1', quantity: 3 },
      ],
      'customer@example.com',
    );

    await handler.execute(dupCommand);

    expect(mockProductRepo.reserveStock).toHaveBeenCalledTimes(1);
    expect(mockProductRepo.reserveStock).toHaveBeenCalledWith('prod-1', 5);
    expect(mockOrderRepo.createPending).toHaveBeenCalledWith(
      expect.objectContaining({ items: mergedItems }),
    );
  });

  it('rolls back earlier reservations and throws NotFoundError when a later product does not exist', async () => {
    mockProductRepo.reserveStock
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    mockProductRepo.releaseReservation.mockResolvedValue(undefined);
    mockProductRepo.findById.mockResolvedValue(null);

    await expect(handler.execute(command)).rejects.toThrow(NotFoundError);
    expect(mockProductRepo.releaseReservation).toHaveBeenCalledTimes(1);
    expect(mockProductRepo.releaseReservation).toHaveBeenCalledWith('prod-1', 2);
    expect(mockProductRepo.findById).toHaveBeenCalledWith('prod-2');
    expect(mockOrderRepo.createPending).not.toHaveBeenCalled();
    expect(mockPublisher.publish).not.toHaveBeenCalled();
  });

  it('rolls back earlier reservations and throws InsufficientStockError when a product lacks stock', async () => {
    mockProductRepo.reserveStock
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    mockProductRepo.releaseReservation.mockResolvedValue(undefined);
    mockProductRepo.findById.mockResolvedValue({
      id: 'prod-2',
      name: 'Widget',
      price: 10,
      availableStock: 0,
      reservedStock: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(handler.execute(command)).rejects.toThrow(InsufficientStockError);
    expect(mockProductRepo.releaseReservation).toHaveBeenCalledWith('prod-1', 2);
    expect(mockOrderRepo.createPending).not.toHaveBeenCalled();
    expect(mockPublisher.publish).not.toHaveBeenCalled();
  });
});
