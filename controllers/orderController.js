import Driver from '../models/Driver.js';
import MenuItem from '../models/MenuItem.js';
import Order, { ACTIVE_STATUSES, STATUSES } from '../models/Order.js';
import Restaurant from '../models/Restaurant.js';
import { HttpError } from '../middleware/errorHandler.js';
import { isId } from '../middleware/validateId.js';
import { paginate, readEnum, readId, readText, withoutUndefined } from '../utils/query.js';

// The order lifecycle: which status can come next
const NEXT_STATUSES = {
  pending: ['preparing', 'cancelled'],
  preparing: ['delivered'],
  delivered: [],
  cancelled: [],
};

const POPULATE = [
  { path: 'restaurant', select: 'name phone' },
  { path: 'driver', select: 'name phone' },
];

const setDriverAvailable = (id, isAvailable) => Driver.updateOne({ _id: id }, { isAvailable });

// Reads the menu items from the database and copies their name and price
const buildOrderItems = async (items, restaurantId) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpError(400, 'Order needs at least one item');
  }
  for (const item of items) {
    if (!isId(item?.menuItem)) throw new HttpError(400, 'Invalid menu item id');
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
      throw new HttpError(400, 'Quantity must be a whole number, 1 or more');
    }
  }

  const menuItems = await MenuItem.find({ _id: { $in: items.map((item) => item.menuItem) } });
  const menuItemsById = new Map(menuItems.map((menuItem) => [menuItem.id, menuItem]));

  return items.map(({ menuItem: id, quantity }) => {
    const menuItem = menuItemsById.get(id.toLowerCase());
    if (!menuItem) throw new HttpError(404, 'Menu item not found');
    if (!menuItem.restaurant.equals(restaurantId)) {
      throw new HttpError(400, `${menuItem.name} is from another restaurant`);
    }
    if (!menuItem.isAvailable) throw new HttpError(400, `${menuItem.name} is not available`);
    return { menuItem: menuItem._id, name: menuItem.name, price: menuItem.price, quantity };
  });
};

// 11. POST /api/orders
export const createOrder = async (req, res) => {
  const { customerName, customerPhone, restaurant: restaurantId, items } = req.body || {};
  if (!isId(restaurantId)) throw new HttpError(400, 'Invalid restaurant id');

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) throw new HttpError(404, 'Restaurant not found');
  if (!restaurant.isOpen) throw new HttpError(400, 'Restaurant is closed');

  const orderItems = await buildOrderItems(items, restaurant._id);
  const sum = orderItems.reduce((total, item) => total + item.price * item.quantity, 0);

  const order = await Order.create({
    customerName,
    customerPhone,
    restaurant: restaurant._id,
    items: orderItems,
    total: Math.round(sum * 100) / 100,
  });
  res.status(201).json({ success: true, data: order });
};

// 12. GET /api/orders
export const getOrders = async (req, res) => {
  const filter = withoutUndefined({
    status: readEnum(req.query, 'status', STATUSES),
    customerPhone: readText(req.query, 'customerPhone'),
    restaurant: readId(req.query, 'restaurant'),
  });

  res.json({
    success: true,
    ...(await paginate(Order, filter, req.query, { populate: POPULATE })),
  });
};

// 13. GET /api/orders/:id
export const getOrder = async (req, res) => {
  const order = await Order.findById(req.params.id).populate(POPULATE);
  if (!order) throw new HttpError(404, 'Order not found');
  res.json({ success: true, data: order });
};

// 14. PATCH /api/orders/:id/status
export const updateOrderStatus = async (req, res) => {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) throw new HttpError(400, 'Invalid status');

  const current = await Order.findById(req.params.id);
  if (!current) throw new HttpError(404, 'Order not found');
  if (!NEXT_STATUSES[current.status].includes(status)) {
    throw new HttpError(400, `Cannot change status from ${current.status} to ${status}`);
  }

  // The old status is in the filter, so two requests at the same time cannot both change it
  const order = await Order.findOneAndUpdate(
    { _id: current._id, status: current.status },
    { status },
    { returnDocument: 'after' },
  );
  if (!order) throw new HttpError(400, 'The order was changed by another request, try again');

  if (order.driver && !ACTIVE_STATUSES.includes(status)) {
    await setDriverAvailable(order.driver, true);
  }
  res.json({ success: true, data: order });
};

// 15. DELETE /api/orders/:id
export const deleteOrder = async (req, res) => {
  const order = await Order.findOneAndDelete({
    _id: req.params.id,
    status: { $in: ['pending', 'cancelled'] },
  });
  if (!order) {
    if (!(await Order.exists({ _id: req.params.id }))) throw new HttpError(404, 'Order not found');
    throw new HttpError(400, 'Only pending or cancelled orders can be deleted');
  }

  // The driver of a cancelled order is already free, and may have a new order now
  if (order.status === 'pending' && order.driver) await setDriverAvailable(order.driver, true);
  res.status(204).end();
};

// 25. PATCH /api/orders/:id/driver
export const assignDriver = async (req, res) => {
  const { driver: driverId } = req.body || {};
  if (!isId(driverId)) throw new HttpError(400, 'Invalid driver id');

  const current = await Order.findById(req.params.id);
  if (!current) throw new HttpError(404, 'Order not found');
  if (current.driver) throw new HttpError(400, 'This order already has a driver');
  if (!ACTIVE_STATUSES.includes(current.status)) {
    throw new HttpError(400, `Cannot give a ${current.status} order to a driver`);
  }

  // Check and reserve the driver in one step, so two orders cannot get the same driver
  const driver = await Driver.findOneAndUpdate(
    { _id: driverId, isAvailable: true },
    { isAvailable: false },
  );
  if (!driver) {
    if (!(await Driver.exists({ _id: driverId }))) throw new HttpError(404, 'Driver not found');
    throw new HttpError(400, 'Driver is not available');
  }

  const order = await Order.findOneAndUpdate(
    { _id: current._id, driver: null, status: { $in: ACTIVE_STATUSES } },
    { driver: driver._id },
    { returnDocument: 'after' },
  ).populate('driver', 'name phone');
  if (!order) {
    await setDriverAvailable(driver._id, true);
    throw new HttpError(400, 'The order was changed by another request, try again');
  }
  res.json({ success: true, data: order });
};
