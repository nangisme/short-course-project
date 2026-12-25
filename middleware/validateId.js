import { HttpError } from './errorHandler.js';

// Mongoose also accepts any 12 characters as an id, so check for 24 hex characters
export const isId = (value) => typeof value === 'string' && /^[0-9a-f]{24}$/i.test(value);

// Use with router.param('id', validateId)
export const validateId = (req, res, next, id) => {
  if (!isId(id)) throw new HttpError(400, 'Invalid id');
  next();
};
