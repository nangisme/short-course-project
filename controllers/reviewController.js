import Restaurant from '../models/Restaurant.js';
import Review from '../models/Review.js';
import { HttpError } from '../middleware/errorHandler.js';
import { paginate, pick, readEnum, readNumber, withoutUndefined } from '../utils/query.js';

const checkRestaurantExists = async (id) => {
  if (!(await Restaurant.exists({ _id: id }))) throw new HttpError(404, 'Restaurant not found');
};

// Run this after a review is created, changed or deleted
const updateRestaurantRating = async (restaurantId) => {
  const [result] = await Review.aggregate([
    { $match: { restaurant: restaurantId } },
    { $group: { _id: null, average: { $avg: '$rating' } } },
  ]);
  const rating = result ? Math.round(result.average * 10) / 10 : 0;
  await Restaurant.updateOne({ _id: restaurantId }, { rating });
};

// 16. GET /api/restaurants/:restaurantId/reviews
export const getReviews = async (req, res) => {
  const { restaurantId } = req.params;
  const rating = readNumber(req.query, 'rating');
  if (rating < 1 || rating > 5) throw new HttpError(400, 'Rating must be from 1 to 5');
  const sort = readEnum(req.query, 'sort', ['rating', '-rating']);
  await checkRestaurantExists(restaurantId);

  const filter = withoutUndefined({ restaurant: restaurantId, rating });
  res.json({ success: true, ...(await paginate(Review, filter, req.query, { sort })) });
};

// 17. POST /api/restaurants/:restaurantId/reviews
export const createReview = async (req, res) => {
  const { restaurantId } = req.params;
  await checkRestaurantExists(restaurantId);

  const review = await Review.create({
    ...pick(req.body, ['customerName', 'rating', 'comment']),
    restaurant: restaurantId,
  });
  await updateRestaurantRating(review.restaurant);
  res.status(201).json({ success: true, data: review });
};

// 18. GET /api/reviews/:id
export const getReview = async (req, res) => {
  const review = await Review.findById(req.params.id).populate('restaurant', 'name');
  if (!review) throw new HttpError(404, 'Review not found');
  res.json({ success: true, data: review });
};

// 19. PATCH /api/reviews/:id
export const updateReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new HttpError(404, 'Review not found');

  review.set(pick(req.body, ['rating', 'comment']));
  await review.save();
  await updateRestaurantRating(review.restaurant);
  res.json({ success: true, data: review });
};

// 20. DELETE /api/reviews/:id
export const deleteReview = async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw new HttpError(404, 'Review not found');

  await updateRestaurantRating(review.restaurant);
  res.json({ success: true, message: 'Review deleted' });
};
