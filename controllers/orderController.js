// Order controller. Part 6, endpoints 11-15.
//
// No try/catch: we "throw fail(status, message)" and the global error handler
// (middleware/errorHandler.js) sends { success: false, error: message }.
// Mongoose ValidationErrors also become 400 there.

import Restaurant from "../models/Restaurant.js";
import MenuItem from "../models/MenuItem.js";
import Driver from "../models/Driver.js";
import Order from "../models/Order.js";
import { fail } from "../middleware/errorHandler.js";
import { sendPage } from "../middleware/paginate.js";

// A MongoDB ObjectId is exactly 24 hex characters.
const checkId = (id, label = "id") => {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) throw fail(400, `Invalid ${label}`);
};

// The allowed order statuses. Same list as the enum in models/Order.js.
const STATUSES = ["pending", "preparing", "delivered", "cancelled"];

// 11. POST /api/orders
// Body: { customerName, customerPhone, restaurant, items: [{ menuItem, quantity }] }
// The client sends only the menu item id and quantity. The server looks up
// the name and price itself, so a client can't send a fake price.
export const createOrder = async (req, res) => {
    const { customerName, customerPhone, restaurant, items } = req.body || {};

    // The restaurant must be sent and must really exist.
    if (!restaurant) throw fail(400, "Restaurant is required");
    checkId(restaurant, "restaurant id");
    if (!(await Restaurant.exists({ _id: restaurant }))) throw fail(404, "Restaurant not found");

    if (!Array.isArray(items) || items.length === 0) throw fail(400, "Order needs at least one item");

    const orderItems = [];
    for (const item of items) {
        if (!item || !item.menuItem) throw fail(400, "Menu item is required");
        checkId(item.menuItem, "menu item id");

        const menuItem = await MenuItem.findById(item.menuItem);
        if (!menuItem) throw fail(404, "Menu item not found");
        // A dish from another restaurant can't be in this order.
        if (String(menuItem.restaurant) !== String(restaurant)) {
            throw fail(400, `${menuItem.name} does not belong to this restaurant`);
        }
        if (!menuItem.isAvailable) throw fail(400, `${menuItem.name} is not available`);

        // Copy name and price into the order ("snapshot"), so later price
        // changes or deleted dishes don't change old orders.
        orderItems.push({
            menuItem: menuItem._id,
            name: menuItem.name,
            price: menuItem.price,
            quantity: item.quantity,
        });
    }

    // total and status are NOT taken from the client: the model computes
    // total, and status defaults to "pending". create() runs the validators.
    const order = await Order.create({ customerName, customerPhone, restaurant, items: orderItems });

    // 201 means "created".
    res.status(201).json({ success: true, data: order });
};

// 12. GET /api/orders?status=pending&restaurant=<id>&page=1&limit=10
// A list of orders, with filters and pagination.
export const getOrders = async (req, res) => {
    const { status, restaurant } = req.query;
    const filter = {};
    if (status !== undefined) {
        if (!STATUSES.includes(status)) throw fail(400, `Status must be one of: ${STATUSES.join(", ")}`);
        filter.status = status;
    }
    if (restaurant !== undefined) {
        checkId(restaurant, "restaurant id");
        filter.restaurant = restaurant;
    }
    await sendPage(req, res, Order, filter);
};

// 13. GET /api/orders/:id
// One order. populate() swaps the restaurant and driver ids for the real
// documents, so the client gets names without a second request.
export const getOrder = async (req, res) => {
    checkId(req.params.id);
    const order = await Order.findById(req.params.id)
        .populate("restaurant", "name category")
        .populate("driver", "name phone vehicle");
    if (!order) throw fail(404, "Order not found");

    res.json({ success: true, data: order });
};

// 14. PATCH /api/orders/:id/status
// Body: { status }
export const updateOrderStatus = async (req, res) => {
    checkId(req.params.id);
    const { status } = req.body || {};
    if (!STATUSES.includes(status)) throw fail(400, `Status must be one of: ${STATUSES.join(", ")}`);

    const order = await Order.findById(req.params.id);
    if (!order) throw fail(404, "Order not found");

    // A finished order can't change anymore.
    if (order.status === "delivered" || order.status === "cancelled") {
        throw fail(400, `A ${order.status} order cannot be changed`);
    }

    order.status = status;
    await order.save();

    // When the order is finished, its driver is free again.
    if ((status === "delivered" || status === "cancelled") && order.driver) {
        await Driver.findByIdAndUpdate(order.driver, { isAvailable: true });
    }

    res.json({ success: true, data: order });
};

// 15. DELETE /api/orders/:id
export const deleteOrder = async (req, res) => {
    checkId(req.params.id);
    const order = await Order.findById(req.params.id);
    if (!order) throw fail(404, "Order not found");

    // An order the restaurant is cooking can't be deleted.
    if (order.status === "preparing") throw fail(400, "A preparing order cannot be deleted");

    // If a driver was still holding this order, free the driver.
    if (order.driver && (order.status === "pending")) {
        await Driver.findByIdAndUpdate(order.driver, { isAvailable: true });
    }

    await order.deleteOne();
    // 204 means "done, nothing to send back".
    res.status(204).end();
};

// 25. PATCH /api/orders/:id/driver
// Body: { driver }
export const assignDriver = async (req, res) => {
    checkId(req.params.id);
    const { driver: driverId } = req.body || {};
    if (!driverId) throw fail(400, "Driver is required");
    checkId(driverId, "driver id");

    const order = await Order.findById(req.params.id);
    if (!order) throw fail(404, "Order not found");
    if (order.status === "delivered" || order.status === "cancelled") {
        throw fail(400, `A ${order.status} order cannot get a driver`);
    }

    const driver = await Driver.findById(driverId);
    if (!driver) throw fail(404, "Driver not found");
    if (String(order.driver) !== String(driver._id) && !driver.isAvailable) {
        throw fail(400, "This driver is not available");
    }

    // If another driver had this order, that driver is free again.
    if (order.driver && String(order.driver) !== String(driver._id)) {
        await Driver.findByIdAndUpdate(order.driver, { isAvailable: true });
    }

    order.driver = driver._id;
    await order.save();
    driver.isAvailable = false;
    await driver.save();

    await order.populate("driver", "name phone vehicle");
    res.json({ success: true, data: order });
};
