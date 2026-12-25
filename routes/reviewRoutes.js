import { Router } from 'express';
import {
  createReview,
  deleteReview,
  getReview,
  getReviews,
  updateReview,
} from '../controllers/reviewController.js';
import { validateId } from '../middleware/validateId.js';

// Nested under /api/restaurants/:restaurantId/reviews (see restaurantRoutes.js).
// mergeParams lets this router read restaurantId from the parent path.
export const restaurantReviewRoutes = Router({ mergeParams: true });

restaurantReviewRoutes.get('/', getReviews);
restaurantReviewRoutes.post('/', createReview);

// /api/reviews
const router = Router();

router.param('id', validateId);

router.get('/:id', getReview);
router.patch('/:id', updateReview);
router.delete('/:id', deleteReview);

export default router;
