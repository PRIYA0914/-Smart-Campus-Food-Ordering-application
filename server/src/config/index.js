/**
 * Aggregated configuration export.
 *
 * Single import point for all configuration modules.
 * Consumers use: const { environment, connectDatabase } = require('../config');
 */

const environment = require('./environment');
const { connectDatabase } = require('./db');
const { logger, morganStream } = require('./logger');

module.exports = {
  environment,
  connectDatabase,
  logger,
  morganStream,
};
