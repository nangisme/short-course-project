// Make an error that carries an HTTP status: "throw fail(404, 'Not found')"
export const fail = (status, message) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

// Unknown route
export const notFound = (req, res) => {
    res.status(404).json({ success: false, error: "Route not found" });
};

// One error handler for the whole API. It must be the last middleware.
const errorHandler = (err, req, res, next) => {
    let status = err.status || 500;

    // Schema validation error, or a value that cannot be cast
    if (err.name === "ValidationError" || err.name === "CastError") status = 400;

    // Unexpected errors: do not show details to the client
    const message = status === 500 ? "Server error" : err.message;
    if (status === 500) console.error(err);

    res.status(status).json({ success: false, error: message });
};

export default errorHandler;
