const AppError = require('./AppError');
const { HTTP_STATUS } = require('../constants');

/**
 * Thrown when request data fails schema validation.
 * Maps to HTTP 422 (Unprocessable Entity).
 *
 * Carries structured details array for field-level error reporting.
 */
class ValidationError extends AppError {
  /**
   * @param {string} [message='Validation failed']
   * @param {Array<{field: string, message: string}>} [details=[]]
   */
  constructor(message = 'Validation failed', details = []) {
    super(message, HTTP_STATUS.UNPROCESSABLE_ENTITY);
    this.details = details;
  }
}

module.exports = ValidationError;
