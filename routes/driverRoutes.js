// Driver routes. Part 8, endpoints 21-24.
// server.js mounts this router at "/api/drivers".
// Endpoint 25 is PATCH /api/orders/:id/driver (orderRoutes.js).

import { Router } from "express";
import { getDrivers, createDriver, updateDriver, deleteDriver } from "../controllers/driverController.js";

const router = Router();

router.get("/", getDrivers);          // 21. list
router.post("/", createDriver);       // 22. add
router.patch("/:id", updateDriver);   // 23. change
router.delete("/:id", deleteDriver);  // 24. delete

export default router;
