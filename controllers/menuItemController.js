// Menu item controller. Part 5, endpoints 6-10.

import Restaurant from "../models/Restaurant.js";
import Order from "../models/Order.js";
import MenuItem from "../models/MenuItem.js";

const fail = (status, message) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

const checkId = (id, label = "id") => {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) throw fail(400, `Invalid ${label}`);
};

const SORTS = ["price", "-price", "name", "-name"];

// 6. GET /api/menu-items?restaurant=<id>&isAvailable=true&sort=price&page=1&limit=10
export const getMenuItems = async (req, res) => {
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);

    if (!Number.isInteger(page) || page < 1) throw fail(400, "Page must be 1 or more");
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw fail(400, "Limit must be between 1 and 100");

    const filter = {};
    const { restaurant, isAvailable, sort = "-createdAt" } = req.query;

    if (restaurant !== undefined) {
        checkId(restaurant, "restaurant id");
        filter.restaurant = restaurant;
    }

    if (isAvailable !== undefined) {
        if (isAvailable !== "true" && isAvailable !== "false") throw fail(400, "isAvailable must be true or false");
        filter.isAvailable = isAvailable === "true";
    }

    if (sort !== "-createdAt" && !SORTS.includes(sort)) throw fail(400, `Sort must be one of: ${SORTS.join(", ")}`);

    const [menuItems, total] = await Promise.all([
        MenuItem.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
        MenuItem.countDocuments(filter),
    ]);
    const totalPages = Math.ceil(total / limit);

    res.json({
        success: true,
        data: menuItems,
        pagination: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
    });
};

// 7. GET /api/menu-items/:id
export const getMenuItem = async (req, res) => {
    checkId(req.params.id);

    const menuItem = await MenuItem.findById(req.params.id).populate("restaurant", "name category");

    if (!menuItem) throw fail(404, "Menu item not found");

    res.json({ success: true, data: menuItem });
};

// 8. POST /api/menu-items
export const createMenuItem = async (req, res) => {
    const { name, description, price, restaurant, isAvailable } = req.body || {};

    if (!restaurant) throw fail(400, "Restaurant is required");
    checkId(restaurant, "restaurant id");
    const restaurantExists = await Restaurant.exists({ _id: restaurant });
    if (!restaurantExists) throw fail(404, "Restaurant not found");

    const menuItem = await MenuItem.create({ name, description, price, restaurant, isAvailable });

    res.status(201).json({ success: true, data: menuItem });
};

// 9. PATCH /api/menu-items/:id
export const updateMenuItem = async (req, res) => {
    checkId(req.params.id);
    const body = req.body || {};

    const allowed = ["name", "description", "price", "isAvailable"];

    const changes = {};
    for (const field of allowed) {
        if (body[field] !== undefined) changes[field] = body[field];
    }
    if (Object.keys(changes).length === 0) {
        throw fail(400, `Send at least one of: ${allowed.join(", ")}`);
    }

    const menuItem = await MenuItem.findById(req.params.id);
    if (!menuItem) throw fail(404, "Menu item not found");

    menuItem.set(changes);
    await menuItem.save();
    res.json({ success: true, data: menuItem });
};

// 10. DELETE /api/menu-items/:id
export const deleteMenuItem = async (req, res) => {
    checkId(req.params.id);
    const menuItem = await MenuItem.findById(req.params.id);
    if (!menuItem) throw fail(404, "Menu item not found");

    const activeOrder = await Order.exists({
        "items.menuItem": menuItem._id,
        status: { $in: ["pending", "preparing"] },
    });
    if (activeOrder) throw fail(400, "This menu item is in an active order");

    await menuItem.deleteOne();
    res.json({ success: true, message: "Menu item deleted" });
};
