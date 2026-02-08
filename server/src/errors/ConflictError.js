const AppError = require('./AppError');
const { HTTP_STATUS } = require('../constants');

/**
 * Thrown when an operation conflicts with existing state
 * (e.g., duplicate registration).
 * Maps to HTTP 409.
 */
class ConflictError extends AppError {
  /**
   * @param {string} [message='Resource already exists']
   */
  constructor(message = 'Resource already exists') {
    super(message, HTTP_STATUS.CONFLICT);
  }
}

module.exports = ConflictError;
