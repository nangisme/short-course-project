import Restaurant from "../models/Restaurant.js";
import Review from "../models/Review.js";
import Order from "../models/Order.js";
import MenuItem from "../models/MenuItem.js";
import { fail } from "../middleware/errorHandler.js";
import { sendPage } from "../middleware/paginate.js";

const checkId = (id) => {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) throw fail(400, "Invalid id");
};

const CATEGORIES = Restaurant.schema.path("category").enumValues;
const SORTS = ["rating", "-rating", "name", "-name"];

// 1. GET /api/restaurants
export const getRestaurants = async (req, res) => {
    const filter = {};
    const { category, search, sort = "-createdAt" } = req.query;
    if (category !== undefined) {
        if (!CATEGORIES.includes(category)) throw fail(400, `Category must be one of: ${CATEGORIES.join(", ")}`);
        filter.category = category;
    }
    if (search) {
        // escape special characters so the search is plain text
        filter.name = { $regex: String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    }
    if (sort !== "-createdAt" && !SORTS.includes(sort)) throw fail(400, `Sort must be one of: ${SORTS.join(", ")}`);

    await sendPage(req, res, Restaurant, filter, sort);
};

// 2. GET /api/restaurants/:id
export const getRestaurant = async (req, res) => {
    checkId(req.params.id);
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) throw fail(404, "Restaurant not found");
    res.json({ success: true, data: restaurant });
};

// 3. POST /api/restaurants
export const createRestaurant = async (req, res) => {
    const { name, category, address, phone, isOpen } = req.body || {};
    // rating is set by the server, so a rating from the client is ignored
    const restaurant = await Restaurant.create({ name, category, address, phone, isOpen });
    res.status(201).json({ success: true, data: restaurant });
};

// 4. PUT /api/restaurants/:id
export const replaceRestaurant = async (req, res) => {
    checkId(req.params.id);
    const { name, category, address, phone, isOpen } = req.body || {};
    if (!name || !category || !address) throw fail(400, "name, category and address are required");

    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) throw fail(404, "Restaurant not found");

    // replace every field from the body, but keep the rating (the server owns it)
    restaurant.set({ name, category, address, phone, isOpen: isOpen ?? true });
    await restaurant.save(); // save() runs the schema validators
    res.json({ success: true, data: restaurant });
};

// 5. DELETE /api/restaurants/:id
export const deleteRestaurant = async (req, res) => {
    checkId(req.params.id);
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) throw fail(404, "Restaurant not found");

    const activeOrder = await Order.exists({ restaurant: restaurant._id, status: { $in: ["pending", "preparing"] } });
    if (activeOrder) throw fail(400, "This restaurant still has an active order");

    const hasMenuItems = await MenuItem.exists({ restaurant: restaurant._id });
    if (hasMenuItems) throw fail(400, "Delete the menu items of this restaurant first");

    await Review.deleteMany({ restaurant: restaurant._id });
    await restaurant.deleteOne();
    res.json({ success: true, message: "Restaurant deleted" });
};
