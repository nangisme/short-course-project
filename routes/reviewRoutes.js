// Review routes. Part 7, endpoints 18-20.
// server.js mounts this router at "/api/reviews".
// Endpoints 16-17 live in restaurantRoutes.js (/api/restaurants/:id/reviews).

import { Router } from "express";
import { getReview, updateReview, deleteReview } from "../controllers/reviewController.js";

const router = Router();

router.get("/:id", getReview);        // 18. get one
router.patch("/:id", updateReview);   // 19. change
router.delete("/:id", deleteReview);  // 20. delete

export default router;
