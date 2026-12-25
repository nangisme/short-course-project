// Driver controller. Part 8, endpoints 21-24.
// (Endpoint 25, giving an order to a driver, is in orderController.js.)

import Driver from "../models/Driver.js";
import Order from "../models/Order.js";
import { fail } from "../middleware/errorHandler.js";
import { sendPage } from "../middleware/paginate.js";

const checkId = (id, label = "id") => {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) throw fail(400, `Invalid ${label}`);
};

const VEHICLES = Driver.schema.path("vehicle").enumValues;

// 21. GET /api/drivers?isAvailable=true&vehicle=motorbike&page=1&limit=10
export const getDrivers = async (req, res) => {
    const filter = {};
    const { isAvailable, vehicle } = req.query;
    if (isAvailable !== undefined) {
        if (isAvailable !== "true" && isAvailable !== "false") throw fail(400, "isAvailable must be true or false");
        filter.isAvailable = isAvailable === "true";
    }
    if (vehicle !== undefined) {
        if (!VEHICLES.includes(vehicle)) throw fail(400, `Vehicle must be one of: ${VEHICLES.join(", ")}`);
        filter.vehicle = vehicle;
    }
    await sendPage(req, res, Driver, filter);
};

// 22. POST /api/drivers
// Body: { name, phone, vehicle }
export const createDriver = async (req, res) => {
    const { name, phone, vehicle } = req.body || {};
    // A duplicate phone gives a 409.
    if (phone !== undefined && (await Driver.exists({ phone }))) throw fail(409, "Phone is already used by another driver");
    const driver = await Driver.create({ name, phone, vehicle });
    res.status(201).json({ success: true, data: driver });
};

// 23. PATCH /api/drivers/:id
// Body: any of { name, phone, vehicle }. isAvailable is set by the server.
export const updateDriver = async (req, res) => {
    checkId(req.params.id);
    const body = req.body || {};
    const allowed = ["name", "phone", "vehicle"];

    const changes = {};
    for (const field of allowed) {
        if (body[field] !== undefined) changes[field] = body[field];
    }
    if (Object.keys(changes).length === 0) throw fail(400, `Send at least one of: ${allowed.join(", ")}`);

    const driver = await Driver.findById(req.params.id);
    if (!driver) throw fail(404, "Driver not found");

    if (changes.phone !== undefined && (await Driver.exists({ phone: changes.phone, _id: { $ne: driver._id } }))) {
        throw fail(409, "Phone is already used by another driver");
    }

    driver.set(changes);
    await driver.save();
    res.json({ success: true, data: driver });
};

// 24. DELETE /api/drivers/:id
export const deleteDriver = async (req, res) => {
    checkId(req.params.id);
    const driver = await Driver.findById(req.params.id);
    if (!driver) throw fail(404, "Driver not found");

    const activeOrder = await Order.exists({ driver: driver._id, status: { $in: ["pending", "preparing"] } });
    if (activeOrder) throw fail(400, "This driver still has an active order");

    await driver.deleteOne();
    res.json({ success: true, message: "Driver deleted" });
};
