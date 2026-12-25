// Order routes. Part 6, endpoints 11-15.
// server.js mounts this router at "/api/orders".

import { Router } from "express";
import {
    createOrder,
    getOrders,
    getOrder,
    updateOrderStatus,
    deleteOrder,
    assignDriver,
} from "../controllers/orderController.js";

const router = Router();

router.post("/", createOrder);                   // 11. place an order
router.get("/", getOrders);                      // 12. list
router.get("/:id", getOrder);                    // 13. get one
router.patch("/:id/status", updateOrderStatus);  // 14. change status
router.delete("/:id", deleteOrder);              // 15. delete
router.patch("/:id/driver", assignDriver);       // 25. give to a driver

export default router;
