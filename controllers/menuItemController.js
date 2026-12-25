import MenuItem from '../models/MenuItem.js';
import Restaurant from '../models/Restaurant.js';
import { HttpError } from '../middleware/errorHandler.js';
import {
  paginate,
  pick,
  readBoolean,
  readEnum,
  readId,
  readNumber,
  withoutUndefined,
} from '../utils/query.js';

const EDITABLE_FIELDS = ['name', 'description', 'price', 'isAvailable'];

// 6. GET /api/menu-items
export const getMenuItems = async (req, res) => {
  const price = withoutUndefined({
    $gte: readNumber(req.query, 'minPrice'),
    $lte: readNumber(req.query, 'maxPrice'),
  });
  const filter = withoutUndefined({
    restaurant: readId(req.query, 'restaurant'),
    isAvailable: readBoolean(req.query, 'isAvailable'),
    price: Object.keys(price).length ? price : undefined,
  });
  const sort = readEnum(req.query, 'sort', ['price', '-price']);

  res.json({ success: true, ...(await paginate(MenuItem, filter, req.query, { sort })) });
};

// 7. GET /api/menu-items/:id
export const getMenuItem = async (req, res) => {
  const item = await MenuItem.findById(req.params.id).populate('restaurant', 'name address');
  if (!item) throw new HttpError(404, 'Menu item not found');
  res.json({ success: true, data: item });
};

// 8. POST /api/menu-items
export const createMenuItem = async (req, res) => {
  const item = new MenuItem(pick(req.body, [...EDITABLE_FIELDS, 'restaurant']));
  await item.validate();
  if (!(await Restaurant.exists({ _id: item.restaurant }))) {
    throw new HttpError(404, 'Restaurant not found');
  }

  await item.save();
  res.status(201).json({ success: true, data: item });
};

// 9. PATCH /api/menu-items/:id
export const updateMenuItem = async (req, res) => {
  const item = await MenuItem.findById(req.params.id);
  if (!item) throw new HttpError(404, 'Menu item not found');

  // restaurant is not editable: an item cannot move to another restaurant
  item.set(pick(req.body, EDITABLE_FIELDS));
  await item.save();
  res.json({ success: true, data: item });
};

// 10. DELETE /api/menu-items/:id
export const deleteMenuItem = async (req, res) => {
  const item = await MenuItem.findByIdAndDelete(req.params.id);
  if (!item) throw new HttpError(404, 'Menu item not found');
  res.json({ success: true, message: 'Menu item deleted' });
};
