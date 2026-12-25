import { Router } from 'express';
import {
  createDriver,
  deleteDriver,
  getDrivers,
  updateDriver,
} from '../controllers/driverController.js';
import { validateId } from '../middleware/validateId.js';

const router = Router();

router.param('id', validateId);

router.get('/', getDrivers);
router.post('/', createDriver);
router.patch('/:id', updateDriver);
router.delete('/:id', deleteDriver);

export default router;
