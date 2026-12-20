// Menu item controller. Part 5, endpoints 6-10.
//
// How errors work in this file:
// This project uses Express 5. When an async handler throws, Express 5
// passes the error to the global error handler (middleware/errorHandler.js).
// That handler reads error.status and sends { success: false, error: message }.
// So we never write try/catch here: we just "throw fail(status, message)".
// Mongoose ValidationErrors (e.g. price below 0.5) also become 400 there.

import Restaurant from "../models/Restaurant.js";
import Order from "../models/Order.js";
import MenuItem from "../models/MenuItem.js";

// Make an error that carries an HTTP status for the error handler.
const fail = (status, message) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

// A MongoDB ObjectId is exactly 24 hex characters. Checking it before the
// database call gives a clear 400 "Invalid id" instead of a crash.
const checkId = (id, label = "id") => {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) throw fail(400, `Invalid ${label}`);
};

// Sort values the client may send. A whitelist stops the client from
// sorting by any field it likes (or sending something strange).
// "-" in front means descending (biggest first).
const SORTS = ["price", "-price", "name", "-name"];

// 6. GET /api/menu-items?restaurant=<id>&isAvailable=true&sort=price&page=1&limit=10
// A list of menu items, with filters, sorting and pagination.
export const getMenuItems = async (req, res) => {
    // Query string values always arrive as strings, so we turn page and
    // limit into numbers. If they are missing we use the defaults 1 and 10.
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);
    // Number("abc") is NaN, and Number.isInteger(NaN) is false, so this also
    // catches text. The max of 100 stops one request from loading everything.
    if (!Number.isInteger(page) || page < 1) throw fail(400, "Page must be 1 or more");
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw fail(400, "Limit must be between 1 and 100");

    // Build the MongoDB filter step by step: only add a condition
    // when the client actually sent that query value.
    const filter = {};
    const { restaurant, isAvailable, sort = "-createdAt" } = req.query;

    if (restaurant !== undefined) {
        checkId(restaurant, "restaurant id");
        filter.restaurant = restaurant;
    }

    // "true"/"false" are strings in the URL, so we compare the text and
    // turn it into a real boolean. Anything else is a client mistake.
    if (isAvailable !== undefined) {
        if (isAvailable !== "true" && isAvailable !== "false") throw fail(400, "isAvailable must be true or false");
        filter.isAvailable = isAvailable === "true";
    }

    // Newest first by default; otherwise the value must be in our whitelist.
    if (sort !== "-createdAt" && !SORTS.includes(sort)) throw fail(400, `Sort must be one of: ${SORTS.join(", ")}`);

    // Two queries that don't depend on each other, so run them at the same
    // time with Promise.all: one gets this page, one counts all matches.
    // skip((page - 1) * limit): page 1 skips 0, page 2 skips "limit" items...
    const [menuItems, total] = await Promise.all([
        MenuItem.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
        MenuItem.countDocuments(filter),
    ]);
    const totalPages = Math.ceil(total / limit);

    // Same response shape as GET /api/restaurants, so the client can
    // handle every list the same way.
    res.json({
        success: true,
        data: menuItems,
        pagination: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
    });
};

// 7. GET /api/menu-items/:id
// One menu item, with its restaurant's name and category.
export const getMenuItem = async (req, res) => {
    checkId(req.params.id);

    // findById returns the item, or null if no item has this id.
    // populate() swaps the restaurant id for the real restaurant document
    // (only name and category, plus _id), so the client sees the
    // restaurant's name without making a second request.
    const menuItem = await MenuItem.findById(req.params.id).populate("restaurant", "name category");

    // Valid id, but nothing has it: 404 "not found".
    if (!menuItem) throw fail(404, "Menu item not found");

    res.json({ success: true, data: menuItem });
};

// 8. POST /api/menu-items
// Body: { name, description, price, restaurant, isAvailable }
export const createMenuItem = async (req, res) => {
    // "|| {}" stops a crash if the request has no JSON body at all.
    // We pick only the fields we allow, so a client can't sneak in extra
    // fields like _id or createdAt.
    const { name, description, price, restaurant, isAvailable } = req.body || {};

    // The schema would say "Restaurant is required", but it can't know if
    // the id points to a real restaurant. So we check that ourselves:
    // a menu item for a restaurant that doesn't exist makes no sense.
    if (!restaurant) throw fail(400, "Restaurant is required");
    checkId(restaurant, "restaurant id");
    const restaurantExists = await Restaurant.exists({ _id: restaurant });
    if (!restaurantExists) throw fail(404, "Restaurant not found");

    // create() runs the schema validators (name required, price >= 0.5...).
    // If one fails it throws a ValidationError, which the error handler
    // turns into a 400.
    const menuItem = await MenuItem.create({ name, description, price, restaurant, isAvailable });

    // 201 means "created". It's the right status for a successful POST.
    res.status(201).json({ success: true, data: menuItem });
};

// 9. PATCH /api/menu-items/:id
// Body: any of { name, description, price, isAvailable }
// PATCH changes only the fields that were sent (PUT would replace all).
export const updateMenuItem = async (req, res) => {
    checkId(req.params.id);
    const body = req.body || {};

    // The fields a client is allowed to change. "restaurant" is not here:
    // moving a dish to another restaurant is not a normal edit.
    const allowed = ["name", "description", "price", "isAvailable"];

    // Copy only the allowed fields that are actually in the body.
    // Checking "!== undefined" (not just "if (body[field])") matters:
    // isAvailable: false must still be applied.
    const changes = {};
    for (const field of allowed) {
        if (body[field] !== undefined) changes[field] = body[field];
    }
    if (Object.keys(changes).length === 0) {
        throw fail(400, `Send at least one of: ${allowed.join(", ")}`);
    }

    const menuItem = await MenuItem.findById(req.params.id);
    if (!menuItem) throw fail(404, "Menu item not found");

    // set() + save() (instead of findByIdAndUpdate) so the schema
    // validators run, e.g. price must still be at least 0.5.
    menuItem.set(changes);
    await menuItem.save();
    res.json({ success: true, data: menuItem });
};

// 10. DELETE /api/menu-items/:id
export const deleteMenuItem = async (req, res) => {
    checkId(req.params.id);
    const menuItem = await MenuItem.findById(req.params.id);
    if (!menuItem) throw fail(404, "Menu item not found");

    // Don't delete a dish that a restaurant is still cooking or about to
    // cook. "items.menuItem" looks inside the items array of each order.
    // Old (delivered or cancelled) orders are fine: they saved the name and
    // price when they were placed, so they don't need this document anymore.
    const activeOrder = await Order.exists({
        "items.menuItem": menuItem._id,
        status: { $in: ["pending", "preparing"] },
    });
    if (activeOrder) throw fail(400, "This menu item is in an active order");

    await menuItem.deleteOne();
    // The Postman test expects a message string, like the restaurant delete.
    res.json({ success: true, message: "Menu item deleted" });
};
