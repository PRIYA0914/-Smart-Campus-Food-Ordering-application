/**
 * Centralized error handling middleware.
 *
 * This is the ONLY place where errors are converted to HTTP responses.
 * No controller or service should send error responses directly.
 *
 * Strategy:
 * 1. Operational errors (AppError subclasses) → structured response
 *    with appropriate status code and message safe for clients.
 * 2. Mongoose validation errors → transformed to ValidationError format.
 * 3. Mongoose duplicate key errors → ConflictError.
 * 4. Unknown/programmer errors → generic 500 with no internal details
 *    exposed to the client. Logged for debugging.
 *
 * In production, stack traces are NEVER sent to the client.
 */

const { AppError, ValidationError } = require('../errors');
const { sendError } = require('../utils/responseHelper');
const { HTTP_STATUS } = require('../constants');
const { environment, logger } = require('../config');

/**
 * Express error-handling middleware (4 parameters required).
 * @param {Error} err
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
const errorHandler = (err, req, res, _next) => {
  // Structured error logging via Winston
  const logMeta = {
    requestId: req.requestId,
    method: req.method,
    url: req.originalUrl,
    statusCode: err.statusCode || 500,
    stack: environment.isDevelopment ? err.stack : undefined,
  };

  if (err instanceof AppError) {
    logger.warn(err.message, logMeta);
  } else {
    logger.error(err.message || 'Unexpected error', logMeta);
  }

  // --- Handle known operational errors ---
  if (err instanceof AppError) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      details: err instanceof ValidationError ? err.details : [],
    });
  }

  // --- Handle Mongoose validation error ---
  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.keys(err.errors).map((field) => ({
      field,
      message: err.errors[field].message,
    }));

    return sendError(res, {
      statusCode: HTTP_STATUS.UNPROCESSABLE_ENTITY,
      message: 'Validation failed',
      details,
    });
  }

  // --- Handle Mongoose duplicate key error ---
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return sendError(res, {
      statusCode: HTTP_STATUS.CONFLICT,
      message: `Duplicate value for field: ${field}`,
    });
  }

  // --- Handle Mongoose cast error (invalid ObjectId) ---
  if (err.name === 'CastError') {
    return sendError(res, {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: `Invalid ${err.path}: ${err.value}`,
    });
  }

  // --- Fallback: unexpected/programmer error ---
  return sendError(res, {
    statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    message: environment.isProduction
      ? 'An unexpected error occurred'
      : err.message,
  });
};

module.exports = errorHandler;
