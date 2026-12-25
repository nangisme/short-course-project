import { Router } from 'express';
import {
  assignDriver,
  createOrder,
  deleteOrder,
  getOrder,
  getOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { validateId } from '../middleware/validateId.js';

const router = Router();

router.param('id', validateId);

router.get('/', getOrders);
router.post('/', createOrder);
router.get('/:id', getOrder);
router.delete('/:id', deleteOrder);
router.patch('/:id/status', updateOrderStatus);
router.patch('/:id/driver', assignDriver);

export default router;
