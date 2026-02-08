const AppError = require('./AppError');
const { HTTP_STATUS } = require('../constants');

/**
 * Thrown when authentication fails (invalid credentials, expired token).
 * Maps to HTTP 401.
 */
class AuthenticationError extends AppError {
  /**
   * @param {string} [message='Authentication failed']
   */
  constructor(message = 'Authentication failed') {
    super(message, HTTP_STATUS.UNAUTHORIZED);
  }
}

module.exports = AuthenticationError;
