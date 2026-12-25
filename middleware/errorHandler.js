// An error with a status code. Controllers throw it, the handler below sends it.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
};

const toResponse = (err) => {
  if (err.name === 'ValidationError') return [400, err.message];
  if (err.name === 'CastError') return [400, `Invalid ${err.path === '_id' ? 'id' : err.path}`];
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    return [400, `${field[0].toUpperCase()}${field.slice(1)} already exists`];
  }
  if (err.type === 'entity.parse.failed') return [400, 'Invalid JSON'];
  if (err.status >= 400 && err.status < 500) return [err.status, err.message];
  return [500, 'Internal server error'];
};

// Express knows this is an error handler because it has 4 parameters
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const [status, message] = toResponse(err);
  if (status === 500) console.error(err);
  res.status(status).json({ success: false, error: message });
};
