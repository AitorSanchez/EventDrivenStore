// ─────────────────────────────────────────────────────────────────────────────
// Port: IOrderRepository
// Hexagonal "driven" port — defines the contract for order persistence.
// No Mongoose / infrastructure imports allowed here.
// ─────────────────────────────────────────────────────────────────────────────

export interface OrderItem {
  productId: string;
  quantity: number;
}

export interface OrderViewItem extends OrderItem {
  product?: {
    name: string;
    price: number;
  };
}

export interface OrderData {
  id: string;
  items: OrderItem[];
  customerEmail: string;
  status: 'pending' | 'completed' | 'cancelled';
  eventId: string;
  createdAt: Date;
  updatedAt: Date;
}

/** Enriched view with populated product info — used for read-side queries. */
export interface OrderViewData extends OrderData {
  items: OrderViewItem[];
}

export interface CreatePendingOrderData {
  items: OrderItem[];
  customerEmail: string;
  eventId: string;
}

export interface IOrderRepository {
  /** Create an order in 'pending' status. */
  createPending(data: CreatePendingOrderData): Promise<OrderData>;

  /** Find order by ID with populated product name/price — read-optimised. */
  findByIdPopulated(id: string): Promise<OrderViewData | null>;
}
