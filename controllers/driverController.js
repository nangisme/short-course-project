import Driver, { VEHICLES } from '../models/Driver.js';
import Order, { ACTIVE_STATUSES } from '../models/Order.js';
import { HttpError } from '../middleware/errorHandler.js';
import { paginate, pick, readBoolean, readEnum, withoutUndefined } from '../utils/query.js';

const FIELDS = ['name', 'phone', 'vehicle', 'isAvailable'];

const findDriver = async (id) => {
  const driver = await Driver.findById(id);
  if (!driver) throw new HttpError(404, 'Driver not found');
  return driver;
};

const checkNoActiveOrder = async (driverId) => {
  if (await Order.exists({ driver: driverId, status: { $in: ACTIVE_STATUSES } })) {
    throw new HttpError(400, 'This driver still has an active order');
  }
};

// 21. GET /api/drivers
export const getDrivers = async (req, res) => {
  const filter = withoutUndefined({
    vehicle: readEnum(req.query, 'vehicle', VEHICLES),
    isAvailable: readBoolean(req.query, 'isAvailable'),
  });
  res.json({ success: true, ...(await paginate(Driver, filter, req.query)) });
};

// 22. POST /api/drivers
export const createDriver = async (req, res) => {
  const driver = await Driver.create(pick(req.body, FIELDS));
  res.status(201).json({ success: true, data: driver });
};

// 23. PATCH /api/drivers/:id
export const updateDriver = async (req, res) => {
  const driver = await findDriver(req.params.id);
  const changes = pick(req.body, FIELDS);
  driver.set(changes);
  if ('isAvailable' in changes && driver.isAvailable) await checkNoActiveOrder(driver._id);

  await driver.save();
  res.json({ success: true, data: driver });
};

// 24. DELETE /api/drivers/:id
export const deleteDriver = async (req, res) => {
  const driver = await findDriver(req.params.id);
  await checkNoActiveOrder(driver._id);

  await driver.deleteOne();
  res.json({ success: true, message: 'Driver deleted' });
};
