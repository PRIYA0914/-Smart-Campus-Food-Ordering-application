/**
 * Base application error class.
 *
 * Rationale: All custom errors extend this base class, enabling the
 * centralized error handler to distinguish operational errors (expected,
 * like validation failures) from programmer errors (unexpected bugs).
 *
 * The `isOperational` flag drives this distinction:
 * - Operational errors → return structured error response to client
 * - Programmer errors → log, return generic 500, trigger alerts
 */

class AppError extends Error {
  /**
   * @param {string} message - Human-readable error description
   * @param {number} statusCode - HTTP status code
   * @param {boolean} [isOperational=true] - Whether this is an expected error
   */
  constructor(message, statusCode, isOperational = true) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Capture stack trace excluding the constructor call
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
