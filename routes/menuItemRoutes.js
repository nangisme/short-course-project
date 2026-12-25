import { Router } from 'express';
import {
  createMenuItem,
  deleteMenuItem,
  getMenuItem,
  getMenuItems,
  updateMenuItem,
} from '../controllers/menuItemController.js';
import { validateId } from '../middleware/validateId.js';

const router = Router();

router.param('id', validateId);

router.get('/', getMenuItems);
router.post('/', createMenuItem);
router.get('/:id', getMenuItem);
router.patch('/:id', updateMenuItem);
router.delete('/:id', deleteMenuItem);

export default router;
