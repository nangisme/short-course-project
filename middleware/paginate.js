// Runs mongoose-paginate-v2 for a list endpoint and sends the response.
// Checks ?page (default 1) and ?limit (default 10, max 100) first.

import { fail } from "./errorHandler.js";

export const sendPage = async (req, res, Model, filter = {}, sort = "-createdAt") => {
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);
    if (!Number.isInteger(page) || page < 1) throw fail(400, "Page must be 1 or more");
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw fail(400, "Limit must be between 1 and 100");

    const result = await Model.paginate(filter, { page, limit, sort });

    res.json({
        success: true,
        data: result.docs,
        pagination: {
            page: result.page,
            limit: result.limit,
            total: result.totalDocs,
            totalPages: result.totalPages,
            hasNextPage: result.hasNextPage,
            hasPrevPage: result.hasPrevPage,
        },
    });
};
