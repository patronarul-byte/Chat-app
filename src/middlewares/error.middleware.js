const { UniqueConstraintError, ValidationError, ForeignKeyConstraintError } = require('sequelize');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const config = require('../config');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = err;

  // ── Convert Sequelize errors to ApiError ─────────────────────
  if (err instanceof UniqueConstraintError) {
    const field = err.errors?.[0]?.path || 'field';
    error = ApiError.conflict(`${field} already exists`);
  } else if (err instanceof ValidationError) {
    const errors = err.errors.map((e) => ({ field: e.path, message: e.message }));
    error = ApiError.badRequest('Database validation failed', errors);
  } else if (err instanceof ForeignKeyConstraintError) {
    error = ApiError.badRequest('Referenced resource does not exist');
  } else if (!(err instanceof ApiError)) {
    error = ApiError.internal(config.env === 'production' ? 'Internal Server Error' : err.message);
  }

  // Log non-operational errors
  if (!error.isOperational) {
    logger.error('Unhandled Error', { message: err.message, stack: err.stack, url: req.url, method: req.method });
  }

  const response = {
    success: false,
    message: error.message,
  };

  if (error.errors?.length) response.errors = error.errors;
  if (config.env === 'development' && !error.isOperational) response.stack = err.stack;

  res.status(error.statusCode || 500).json(response);
};

const notFound = (req, res, next) => {
  next(ApiError.notFound(`Route ${req.originalUrl} not found`));
};

module.exports = { errorHandler, notFound };
