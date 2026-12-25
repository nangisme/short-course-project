// Menu item controller. Part 5, endpoints 6-10.
//
// Errors: Express 5 sends anything thrown in an async handler to the global
// error handler (middleware/errorHandler.js), so we just "throw fail(status, message)".
// Mongoose ValidationErrors (e.g. price below 0.5) also become 400 there.

import Restaurant from "../models/Restaurant.js";
import Order from "../models/Order.js";
import MenuItem from "../models/MenuItem.js";
import { fail } from "../middleware/errorHandler.js";
import { sendPage } from "../middleware/paginate.js";

// A MongoDB ObjectId is exactly 24 hex characters.
const checkId = (id, label = "id") => {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) throw fail(400, `Invalid ${label}`);
};

// Sort values the client may send ("-" means descending).
const SORTS = ["price", "-price", "name", "-name"];

// 6. GET /api/menu-items?restaurant=<id>&isAvailable=true&sort=price&page=1&limit=10
export const getMenuItems = async (req, res) => {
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

    await sendPage(req, res, MenuItem, filter, sort);
};

// 7. GET /api/menu-items/:id
// One menu item, with its restaurant's name and category.
export const getMenuItem = async (req, res) => {
    checkId(req.params.id);
    const menuItem = await MenuItem.findById(req.params.id).populate("restaurant", "name category");
    if (!menuItem) throw fail(404, "Menu item not found");
    res.json({ success: true, data: menuItem });
};

// 8. POST /api/menu-items
// Body: { name, description, price, restaurant, isAvailable }
export const createMenuItem = async (req, res) => {
    // Pick only the allowed fields, so a client can't sneak in _id or createdAt.
    const { name, description, price, restaurant, isAvailable } = req.body || {};

    // The restaurant must be sent and must really exist.
    if (!restaurant) throw fail(400, "Restaurant is required");
    checkId(restaurant, "restaurant id");
    if (!(await Restaurant.exists({ _id: restaurant }))) throw fail(404, "Restaurant not found");

    const menuItem = await MenuItem.create({ name, description, price, restaurant, isAvailable });
    res.status(201).json({ success: true, data: menuItem });
};

// 9. PATCH /api/menu-items/:id
// Body: any of { name, description, price, isAvailable }
export const updateMenuItem = async (req, res) => {
    checkId(req.params.id);
    const body = req.body || {};
    // "restaurant" is not here: moving a dish to another restaurant is not a normal edit.
    const allowed = ["name", "description", "price", "isAvailable"];

    // "!== undefined" so that isAvailable: false is still applied.
    const changes = {};
    for (const field of allowed) {
        if (body[field] !== undefined) changes[field] = body[field];
    }
    if (Object.keys(changes).length === 0) throw fail(400, `Send at least one of: ${allowed.join(", ")}`);

    const menuItem = await MenuItem.findById(req.params.id);
    if (!menuItem) throw fail(404, "Menu item not found");

    // set() + save() so the schema validators run, e.g. price must be at least 0.5.
    menuItem.set(changes);
    await menuItem.save();
    res.json({ success: true, data: menuItem });
};

// 10. DELETE /api/menu-items/:id
export const deleteMenuItem = async (req, res) => {
    checkId(req.params.id);
    const menuItem = await MenuItem.findById(req.params.id);
    if (!menuItem) throw fail(404, "Menu item not found");

    // Don't delete a dish that is in an order still being made.
    // Old orders are fine: they saved the name and price when placed.
    const activeOrder = await Order.exists({
        "items.menuItem": menuItem._id,
        status: { $in: ["pending", "preparing"] },
    });
    if (activeOrder) throw fail(400, "This menu item is in an active order");

    await menuItem.deleteOne();
    res.json({ success: true, message: "Menu item deleted" });
};
