import mongoose, { Document, Schema } from 'mongoose';

export type OrderStatus = 'pending' | 'completed' | 'cancelled';

export interface IOrderItem {
  productId: mongoose.Types.ObjectId;
  quantity: number;
}

export interface IOrder extends Document {
  items: IOrderItem[];
  customerEmail: string;
  status: OrderStatus;
  eventId: string;   // Stored for idempotency in the Worker
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    items: {
      type: [OrderItemSchema],
      required: true,
      validate: {
        validator: (v: IOrderItem[]): boolean => Array.isArray(v) && v.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    customerEmail: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['pending', 'completed', 'cancelled'],
      default: 'pending',
    },
    eventId: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

export const Order = mongoose.model<IOrder>('Order', OrderSchema);
