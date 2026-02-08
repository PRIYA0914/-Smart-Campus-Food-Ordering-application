/**
 * Structured logger — Winston-based, replaces raw console.log.
 *
 * Design decisions:
 * - JSON format in production (machine-parseable, CloudWatch/ELK/Datadog ready)
 * - Colorized printf in development (human readable)
 * - Request ID injected via child logger (see requestId middleware)
 * - Log levels follow RFC 5424: error > warn > info > http > debug
 * - File transports intentionally omitted — Docker/K8s best practice is
 *   to write to stdout and let the orchestrator capture logs
 *
 * Usage:
 *   const { logger } = require('./config');
 *   logger.info('Order placed', { orderId, userId });
 *   // In request context (req.log set by requestId middleware):
 *   req.log.info('Processing', { orderId });
 */

const { createLogger, format, transports } = require('winston');
const environment = require('./environment');

const { combine, timestamp, printf, colorize, json, errors } = format;

/**
 * Human-readable format for development.
 */
const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss.SSS' }),
  errors({ stack: true }),
  printf(({ timestamp: ts, level, message, requestId, ...meta }) => {
    const rid = requestId ? `[${requestId}] ` : '';
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${ts} ${level}: ${rid}${message}${metaStr}`;
  }),
);

/**
 * Structured JSON format for production.
 */
const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  json(),
);

const logger = createLogger({
  level: environment.logging.level,
  defaultMeta: { service: 'smart-campus-api' },
  format: environment.isProduction ? prodFormat : devFormat,
  transports: [new transports.Console()],
  // Prevent Winston from exiting on uncaught exceptions —
  // we handle that in server.js for graceful shutdown
  exitOnError: false,
});

/**
 * Morgan stream adapter — pipes HTTP access logs through Winston.
 */
const morganStream = {
  write: (message) => {
    logger.http(message.trim());
  },
};

module.exports = { logger, morganStream };
