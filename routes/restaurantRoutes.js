import { Router } from "express";
import {
    getRestaurants,
    getRestaurant,
    createRestaurant,
    replaceRestaurant,
    deleteRestaurant,
} from "../controllers/restaurantController.js";

const router = Router();

router.get("/", getRestaurants);
router.post("/", createRestaurant);
router.get("/:id", getRestaurant);
router.put("/:id", replaceRestaurant);
router.delete("/:id", deleteRestaurant);

export default router;
