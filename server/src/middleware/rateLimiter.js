/**
 * Rate limiting middleware — prevents brute-force and abuse.
 *
 * Two limiters:
 * 1. globalLimiter — loose limit on all routes (100 req/15 min per IP)
 * 2. authLimiter — strict limit on auth endpoints (20 req/15 min per IP)
 *
 * Design decisions:
 * - In-memory store (default). For multi-instance deployments, swap to
 *   rate-limit-redis or rate-limit-mongo.
 * - Returns Retry-After header and consistent error envelope.
 * - skip function exempts health check to avoid false 429s from load balancers.
 * - windowMs set to 15 minutes — industry standard for API rate limiting.
 */

const rateLimit = require('express-rate-limit');
const { HTTP_STATUS } = require('../constants');

/**
 * Global limiter — applies to all routes.
 */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true, // RateLimit-* headers (draft-6)
  legacyHeaders: false, // Disable X-RateLimit-*
  skip: (req) => req.path === '/health',
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
    statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
  },
});

/**
 * Strict limiter for auth endpoints — prevents credential stuffing.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
    statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
  },
});

module.exports = { globalLimiter, authLimiter };
