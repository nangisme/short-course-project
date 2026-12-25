import { Router } from "express";
import {
    getRestaurants,
    getRestaurant,
    createRestaurant,
    replaceRestaurant,
    deleteRestaurant,
} from "../controllers/restaurantController.js";
import { getRestaurantReviews, createReview } from "../controllers/reviewController.js";

const router = Router();

router.get("/", getRestaurants);
router.post("/", createRestaurant);
router.get("/:id", getRestaurant);
router.put("/:id", replaceRestaurant);
router.delete("/:id", deleteRestaurant);
router.get("/:id/reviews", getRestaurantReviews);  // 16. reviews of a restaurant
router.post("/:id/reviews", createReview);         // 17. write a review

export default router;
