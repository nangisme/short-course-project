import MenuItem from '../models/MenuItem.js';
import Order, { ACTIVE_STATUSES } from '../models/Order.js';
import Restaurant, { CATEGORIES } from '../models/Restaurant.js';
import Review from '../models/Review.js';
import { HttpError } from '../middleware/errorHandler.js';
import { paginate, pick, readEnum, readText, withoutUndefined } from '../utils/query.js';

// rating is not here, because only the server sets it
const FIELDS = ['name', 'category', 'address', 'phone', 'isOpen'];

const findRestaurant = async (id) => {
  const restaurant = await Restaurant.findById(id);
  if (!restaurant) throw new HttpError(404, 'Restaurant not found');
  return restaurant;
};

// 1. GET /api/restaurants
export const getRestaurants = async (req, res) => {
  const search = readText(req.query, 'search');
  const filter = withoutUndefined({
    category: readEnum(req.query, 'category', CATEGORIES),
    // Escape special characters, so a search for "(" does not break the regex
    name: search
      ? { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
      : undefined,
  });
  const sort = readEnum(req.query, 'sort', ['rating', '-rating', 'name']);

  res.json({ success: true, ...(await paginate(Restaurant, filter, req.query, { sort })) });
};

// 2. GET /api/restaurants/:id
export const getRestaurant = async (req, res) => {
  res.json({ success: true, data: await findRestaurant(req.params.id) });
};

// 3. POST /api/restaurants
export const createRestaurant = async (req, res) => {
  const restaurant = await Restaurant.create(pick(req.body, FIELDS));
  res.status(201).json({ success: true, data: restaurant });
};

// 4. PUT /api/restaurants/:id
export const replaceRestaurant = async (req, res) => {
  const { name, category, address, phone, isOpen = true } = req.body || {};
  if (!name || !category || !address) {
    throw new HttpError(400, 'name, category and address are required');
  }

  const restaurant = await findRestaurant(req.params.id);
  // PUT replaces everything: a phone that is not in the body is removed
  restaurant.set({ name, category, address, phone, isOpen });
  await restaurant.save();
  res.json({ success: true, data: restaurant });
};

// 5. DELETE /api/restaurants/:id
export const deleteRestaurant = async (req, res) => {
  const restaurant = await findRestaurant(req.params.id);

  if (await MenuItem.exists({ restaurant: restaurant._id })) {
    throw new HttpError(400, 'Delete the menu items of this restaurant first');
  }
  if (await Order.exists({ restaurant: restaurant._id, status: { $in: ACTIVE_STATUSES } })) {
    throw new HttpError(400, 'This restaurant still has an active order');
  }

  await restaurant.deleteOne();
  await Review.deleteMany({ restaurant: restaurant._id });
  res.json({ success: true, message: 'Restaurant deleted' });
};
