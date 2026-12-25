import { Router } from 'express';
import {
  createRestaurant,
  deleteRestaurant,
  getRestaurant,
  getRestaurants,
  replaceRestaurant,
} from '../controllers/restaurantController.js';
import { validateId } from '../middleware/validateId.js';
import { restaurantReviewRoutes } from './reviewRoutes.js';

const router = Router();

router.param('id', validateId);
router.param('restaurantId', validateId);

router.get('/', getRestaurants);
router.post('/', createRestaurant);
router.get('/:id', getRestaurant);
router.put('/:id', replaceRestaurant);
router.delete('/:id', deleteRestaurant);

router.use('/:restaurantId/reviews', restaurantReviewRoutes);

export default router;
