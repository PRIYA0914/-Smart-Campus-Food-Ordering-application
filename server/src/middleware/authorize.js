/**
 * Authorization middleware — role-based access control.
 *
 * Usage:
 *   router.get('/admin/vendors', authenticate, authorize(ROLES.ADMIN), controller)
 *
 * Design decisions:
 * - Higher-order function pattern (returns middleware) for role parameterization.
 * - Accepts spread of roles for endpoints accessible to multiple roles.
 * - Depends on `authenticate` middleware running first (req.user must exist).
 * - Throws AuthorizationError (403), NOT AuthenticationError (401),
 *   because the user IS authenticated — they just lack permission.
 */

const { AuthorizationError } = require('../errors');

/**
 * Create an authorization middleware for the given roles.
 * @param {...string} allowedRoles - Roles permitted to access the route
 * @returns {import('express').RequestHandler}
 */
const authorize = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AuthorizationError('Authentication is required before authorization')
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AuthorizationError(
          `Role '${req.user.role}' is not authorized to access this resource`
        )
      );
    }

    return next();
  };
};

module.exports = authorize;
