// Menu item routes. Part 5, endpoints 6-10.
//
// A router is a mini app that holds a group of related routes.
// server.js mounts it at "/api/menu-items", so "/" here means
// "/api/menu-items" and "/:id" means "/api/menu-items/:id".
// ":id" is a URL parameter: Express puts it in req.params.id.

import { Router } from "express";
import {
    getMenuItems,
    getMenuItem,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
} from "../controllers/menuItemController.js";

const router = Router();

router.get("/", getMenuItems);          // 6. list
router.get("/:id", getMenuItem);        // 7. get one
router.post("/", createMenuItem);       // 8. create
router.patch("/:id", updateMenuItem);   // 9. change some fields
router.delete("/:id", deleteMenuItem);  // 10. delete

export default router;
