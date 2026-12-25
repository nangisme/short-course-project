import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    description: { type: String, trim: true },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0.5, 'Price must be at least 0.5'],
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: [true, 'Restaurant is required'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
      required: [true, 'isAvailable must be true or false'],
    },
  },
  { timestamps: true },
);

export default mongoose.model('MenuItem', menuItemSchema);
