import { HttpError } from '../middleware/errorHandler.js';
import { isId } from '../middleware/validateId.js';

// Each reader returns undefined when the parameter is not in the URL,
// and throws a 400 when its value is wrong.

export const readEnum = (query, key, allowed) => {
  const value = query[key];
  if (value === undefined) return undefined;
  if (!allowed.includes(value)) throw new HttpError(400, `Invalid ${key}`);
  return value;
};

export const readBoolean = (query, key) => {
  const value = query[key];
  if (value === undefined) return undefined;
  if (value !== 'true' && value !== 'false') {
    throw new HttpError(400, `${key} must be true or false`);
  }
  return value === 'true';
};

export const readNumber = (query, key) => {
  const value = query[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !value.trim() || !Number.isFinite(Number(value))) {
    throw new HttpError(400, `${key} must be a number`);
  }
  return Number(value);
};

export const readText = (query, key) => {
  const value = query[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new HttpError(400, `Invalid ${key}`);
  return value.trim();
};

export const readId = (query, key) => {
  const value = query[key];
  if (value === undefined) return undefined;
  if (!isId(value)) throw new HttpError(400, `Invalid ${key} id`);
  return value;
};

// Keeps only the fields that have a value, so { a: 1, b: undefined } becomes { a: 1 }
export const withoutUndefined = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));

// Takes only the allowed fields that the client sent
export const pick = (body, fields) =>
  withoutUndefined(Object.fromEntries(fields.map((field) => [field, body?.[field]])));

// Finds one page of documents and builds the pagination object
export const paginate = async (model, filter, query, { sort = '-createdAt', populate = [] } = {}) => {
  const page = readNumber(query, 'page') ?? 1;
  const limit = readNumber(query, 'limit') ?? 10;
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new HttpError(400, 'Page must be a whole number, 1 or more');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new HttpError(400, 'Limit must be between 1 and 100');
  }

  const [data, total] = await Promise.all([
    model
      .find(filter)
      // _id keeps the order the same on every page when two values are equal
      .sort(`${sort} _id`)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(populate),
    model.countDocuments(filter),
  ]);
  const totalPages = Math.ceil(total / limit);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};
