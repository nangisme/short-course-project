// Menu item routes. Part 5, endpoints 6-10.

import { Router } from "express";
import {
    getMenuItems,
    getMenuItem,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
} from "../controllers/menuItemController.js";

const router = Router();

router.get("/", getMenuItems);          
router.get("/:id", getMenuItem);        
router.post("/", createMenuItem);       
router.patch("/:id", updateMenuItem);   
router.delete("/:id", deleteMenuItem);  

export default router;
