import mongoose from 'mongoose';

export const STATUSES = ['pending', 'preparing', 'delivered', 'cancelled'];

// Orders that are not finished yet
export const ACTIVE_STATUSES = ['pending', 'preparing'];

// Embedded in the order. name and price are copies from the menu.
const orderItemSchema = new mongoose.Schema(
  {
    menuItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: [true, 'Menu item is required'],
    },
    name: { type: String, required: [true, 'Name is required'] },
    price: { type: Number, required: [true, 'Price is required'] },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
      validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' },
    },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: [true, 'Customer name is required'], trim: true },
    customerPhone: { type: String, required: [true, 'Customer phone is required'], trim: true },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: [true, 'Restaurant is required'],
    },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (items) => items.length > 0,
        message: 'Order needs at least one item',
      },
    },
    total: { type: Number, required: [true, 'Total is required'] },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Invalid status' },
      default: 'pending',
    },
  },
  { timestamps: true },
);

export default mongoose.model('Order', orderSchema);
