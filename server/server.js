/**
 * Server entry point — HTTP listener + graceful shutdown.
 *
 * Separated from app.js because:
 * - app.js can be imported for supertest integration tests
 * - This file handles process-level concerns (signals, uncaught errors)
 * - Single responsibility: lifecycle management
 *
 * Graceful shutdown strategy:
 * 1. Stop accepting new connections
 * 2. Wait for in-flight requests to complete (10s timeout)
 * 3. Close the database connection
 * 4. Flush logger transports
 * 5. Exit cleanly
 */

const app = require('./src/app');
const { environment, connectDatabase, logger } = require('./src/config');

const SHUTDOWN_TIMEOUT_MS = 10000;

/**
 * Start the server after establishing a DB connection.
 */
const startServer = async () => {
  await connectDatabase();

  const server = app.listen(environment.port, () => {
    logger.info(`Server running on port ${environment.port}`, {
      env: environment.nodeEnv,
      pid: process.pid,
    });
  });

  // Keep-alive timeout > load balancer idle timeout (default 60s on AWS ALB)
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  // --- Graceful shutdown ---
  let isShuttingDown = false;

  const shutdown = (signal) => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;

    logger.info(`${signal} received — initiating graceful shutdown`);

    server.close(() => {
      logger.info('HTTP server closed — no new connections');
      const mongoose = require('mongoose');
      mongoose.connection.close(false).then(() => {
        logger.info('MongoDB connection closed');
        process.exit(0);
      });
    });

    // Force exit after timeout if graceful shutdown stalls
    setTimeout(() => {
      logger.error('Forced shutdown after timeout', { timeoutMs: SHUTDOWN_TIMEOUT_MS });
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  // --- Catch unhandled errors ---
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Rejection', { reason: reason?.message || reason });
    shutdown('UNHANDLED_REJECTION');
  });

  process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception', { error: error.message, stack: error.stack });
    shutdown('UNCAUGHT_EXCEPTION');
  });
};

startServer();
