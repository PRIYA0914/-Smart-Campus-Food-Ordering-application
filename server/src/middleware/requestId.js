/**
 * Request ID middleware — assigns a unique correlation ID to every request.
 *
 * Rationale:
 * - Every log line from a single request shares the same requestId,
 *   enabling end-to-end tracing across async boundaries.
 * - Uses crypto.randomUUID() (Node 19+), zero dependencies.
 * - If the client sends X-Request-Id (e.g. from a gateway), we honor it.
 * - Sets req.log as a Winston child logger with requestId pre-bound.
 * - Exposes the ID via X-Request-Id response header for client debugging.
 *
 * Security note: Client-supplied IDs are truncated to 64 chars to prevent
 * log injection with oversized values.
 */

const crypto = require('crypto');
const { logger } = require('../config/logger');

const MAX_ID_LENGTH = 64;

const requestId = (req, res, next) => {
  const clientId = req.headers['x-request-id'];
  const id =
    clientId && typeof clientId === 'string'
      ? clientId.slice(0, MAX_ID_LENGTH)
      : crypto.randomUUID();

  req.requestId = id;
  res.setHeader('X-Request-Id', id);

  // Child logger with requestId pre-bound — no need to pass it manually
  req.log = logger.child({ requestId: id });

  next();
};

module.exports = requestId;
