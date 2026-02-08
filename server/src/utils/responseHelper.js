/**
 * Standardized API response builder.
 *
 * Rationale: Enforces a consistent envelope structure across all endpoints.
 * Consumers (mobile app) can rely on { success, data, message } shape
 * without checking individual endpoint response formats.
 */

const { HTTP_STATUS } = require('../constants');

/**
 * Send a success response.
 * @param {import('express').Response} res
 * @param {object} options
 * @param {number} [options.statusCode=200]
 * @param {string} [options.message='Success']
 * @param {*} [options.data=null]
 */
const sendSuccess = (res, { statusCode = HTTP_STATUS.OK, message = 'Success', data = null } = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Send an error response.
 * @param {import('express').Response} res
 * @param {object} options
 * @param {number} [options.statusCode=500]
 * @param {string} [options.message='Internal server error']
 * @param {Array} [options.details=[]]
 */
const sendError = (res, { statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, message = 'Internal server error', details = [] } = {}) => {
  return res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(details.length > 0 && { details }),
    },
  });
};

module.exports = { sendSuccess, sendError };
