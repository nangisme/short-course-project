import mongoose from 'mongoose';

export const CATEGORIES = ['khmer', 'chinese', 'fast-food', 'drinks', 'other'];

const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: CATEGORIES, message: 'Invalid category' },
    },
    address: { type: String, required: [true, 'Address is required'], trim: true },
    phone: { type: String, trim: true },
    // Set by the server from the reviews, never by the client
    rating: { type: Number, default: 0, min: 0, max: 5 },
    isOpen: { type: Boolean, default: true, required: [true, 'isOpen must be true or false'] },
  },
  { timestamps: true },
);

export default mongoose.model('Restaurant', restaurantSchema);
