/**
 * JWT token utility functions.
 *
 * Rationale: Centralized token generation and verification.
 * No other module should call jsonwebtoken directly — this is
 * the single source of truth for token operations.
 *
 * Token type is embedded in the payload to prevent cross-use
 * (e.g., using a refresh token as an access token).
 */

const jwt = require('jsonwebtoken');
const { environment } = require('../config');
const { TOKEN_TYPES } = require('../constants');

/**
 * Generate an access token.
 * @param {{ userId: string, role: string }} payload
 * @returns {string}
 */
const generateAccessToken = ({ userId, role }) => {
  return jwt.sign(
    { userId, role, type: TOKEN_TYPES.ACCESS },
    environment.jwt.accessSecret,
    { expiresIn: environment.jwt.accessExpiry }
  );
};

/**
 * Generate a refresh token.
 * @param {{ userId: string }} payload
 * @returns {string}
 */
const generateRefreshToken = ({ userId }) => {
  return jwt.sign(
    { userId, type: TOKEN_TYPES.REFRESH },
    environment.jwt.refreshSecret,
    { expiresIn: environment.jwt.refreshExpiry }
  );
};

/**
 * Verify an access token.
 * @param {string} token
 * @returns {{ userId: string, role: string, type: string }}
 * @throws {jwt.JsonWebTokenError | jwt.TokenExpiredError}
 */
const verifyAccessToken = (token) => {
  const decoded = jwt.verify(token, environment.jwt.accessSecret);
  if (decoded.type !== TOKEN_TYPES.ACCESS) {
    throw new jwt.JsonWebTokenError('Invalid token type');
  }
  return decoded;
};

/**
 * Verify a refresh token.
 * @param {string} token
 * @returns {{ userId: string, type: string }}
 * @throws {jwt.JsonWebTokenError | jwt.TokenExpiredError}
 */
const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(token, environment.jwt.refreshSecret);
  if (decoded.type !== TOKEN_TYPES.REFRESH) {
    throw new jwt.JsonWebTokenError('Invalid token type');
  }
  return decoded;
};

/**
 * Decode a token without verification (for extracting expiry).
 * @param {string} token
 * @returns {object|null}
 */
const decodeToken = (token) => {
  return jwt.decode(token);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken,
};
