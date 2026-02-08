/**
 * Authentication middleware — JWT access token verification.
 *
 * Flow:
 * 1. Extract Bearer token from Authorization header
 * 2. Verify signature and expiry
 * 3. Attach decoded payload { userId, role } to req.user
 * 4. Reject with 401 if any step fails
 *
 * Design decisions:
 * - Stateless verification (no DB lookup). The access token's short
 *   lifetime (15m) makes DB-based revocation unnecessary. Refresh
 *   tokens are DB-checked for revocation.
 * - Token type check prevents refresh tokens from being used as
 *   access tokens (defense in depth via tokenHelper.verifyAccessToken).
 */

const { verifyAccessToken } = require('../utils/tokenHelper');
const { AuthenticationError } = require('../errors');

/**
 * Express middleware that verifies JWT access tokens.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const authenticate = (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Access token is required');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new AuthenticationError('Access token is required');
    }

    const decoded = verifyAccessToken(token);

    // Attach user context for downstream handlers
    req.user = {
      userId: decoded.userId,
      role: decoded.role,
    };

    return next();
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return next(error);
    }
    // jsonwebtoken errors (TokenExpiredError, JsonWebTokenError)
    return next(new AuthenticationError('Invalid or expired access token'));
  }
};

module.exports = authenticate;
