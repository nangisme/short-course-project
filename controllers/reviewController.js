// Review controller. Part 7, endpoints 16-20.
// Errors: we "throw fail(status, message)"; the global error handler sends them.

import Restaurant from "../models/Restaurant.js";
import Review from "../models/Review.js";
import { fail } from "../middleware/errorHandler.js";
import { sendPage } from "../middleware/paginate.js";

const checkId = (id, label = "id") => {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) throw fail(400, `Invalid ${label}`);
};

// The restaurant rating is the average of its reviews (1 decimal), or 0 if none.
// Called after every create, change and delete of a review.
const updateRestaurantRating = async (restaurantId) => {
    const [stats] = await Review.aggregate([
        { $match: { restaurant: restaurantId } },
        { $group: { _id: null, average: { $avg: "$rating" } } },
    ]);
    const rating = stats ? Math.round(stats.average * 10) / 10 : 0;
    await Restaurant.findByIdAndUpdate(restaurantId, { rating });
};

// 16. GET /api/restaurants/:id/reviews?page=1&limit=10
export const getRestaurantReviews = async (req, res) => {
    checkId(req.params.id, "restaurant id");
    if (!(await Restaurant.exists({ _id: req.params.id }))) throw fail(404, "Restaurant not found");
    await sendPage(req, res, Review, { restaurant: req.params.id });
};

// 17. POST /api/restaurants/:id/reviews
// Body: { customerName, rating, comment }
export const createReview = async (req, res) => {
    checkId(req.params.id, "restaurant id");
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) throw fail(404, "Restaurant not found");

    const { customerName, rating, comment } = req.body || {};
    const review = await Review.create({ restaurant: restaurant._id, customerName, rating, comment });
    await updateRestaurantRating(restaurant._id);

    res.status(201).json({ success: true, data: review });
};

// 18. GET /api/reviews/:id
export const getReview = async (req, res) => {
    checkId(req.params.id);
    const review = await Review.findById(req.params.id).populate("restaurant", "name category");
    if (!review) throw fail(404, "Review not found");
    res.json({ success: true, data: review });
};

// 19. PATCH /api/reviews/:id
// Body: any of { rating, comment }
export const updateReview = async (req, res) => {
    checkId(req.params.id);
    const body = req.body || {};
    const allowed = ["rating", "comment"];

    const changes = {};
    for (const field of allowed) {
        if (body[field] !== undefined) changes[field] = body[field];
    }
    if (Object.keys(changes).length === 0) throw fail(400, `Send at least one of: ${allowed.join(", ")}`);

    const review = await Review.findById(req.params.id);
    if (!review) throw fail(404, "Review not found");

    review.set(changes);
    await review.save();
    await updateRestaurantRating(review.restaurant);

    res.json({ success: true, data: review });
};

// 20. DELETE /api/reviews/:id
export const deleteReview = async (req, res) => {
    checkId(req.params.id);
    const review = await Review.findById(req.params.id);
    if (!review) throw fail(404, "Review not found");

    await review.deleteOne();
    await updateRestaurantRating(review.restaurant);

    res.json({ success: true, message: "Review deleted" });
};
