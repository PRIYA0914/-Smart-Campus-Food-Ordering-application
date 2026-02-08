/**
 * HTTP request logger middleware.
 *
 * Uses morgan for structured HTTP access logging, piped through
 * Winston for unified log management.
 *
 * Custom token :requestId correlates access logs with application logs.
 *
 * Rationale: Logging is a cross-cutting concern that belongs in
 * middleware, not scattered across controllers. Morgan + Winston
 * gives us structured, leveled, correlation-aware logging.
 */

const morgan = require('morgan');
const { environment, morganStream } = require('../config');

// Register custom token for request correlation ID
morgan.token('requestId', (req) => req.requestId || '-');

const FORMAT = environment.isProduction
  ? ':remote-addr :method :url :status :res[content-length] - :response-time ms :requestId'
  : ':method :url :status :response-time ms :requestId';

const requestLogger = morgan(FORMAT, { stream: morganStream });

module.exports = requestLogger;
