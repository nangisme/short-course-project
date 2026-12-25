import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: [true, 'Restaurant is required'],
    },
    customerName: { type: String, required: [true, 'Customer name is required'], trim: true },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be from 1 to 5'],
      max: [5, 'Rating must be from 1 to 5'],
    },
    comment: { type: String, maxlength: [500, 'Comment must be 500 characters or less'] },
  },
  { timestamps: true },
);

export default mongoose.model('Review', reviewSchema);
