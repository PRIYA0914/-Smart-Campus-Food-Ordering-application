const AppError = require('./AppError');
const { HTTP_STATUS } = require('../constants');

/**
 * Thrown when an authenticated user lacks permission for a resource.
 * Maps to HTTP 403.
 */
class AuthorizationError extends AppError {
  /**
   * @param {string} [message='Insufficient permissions']
   */
  constructor(message = 'Insufficient permissions') {
    super(message, HTTP_STATUS.FORBIDDEN);
  }
}

module.exports = AuthorizationError;
