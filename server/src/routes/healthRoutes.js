/**
 * Deep health check route — probes backend subsystems.
 *
 * /health        → shallow (always 200 if process alive)
 * /health/ready  → deep (DB ping, memory, uptime)
 *
 * Rationale:
 * - Kubernetes readinessProbe should hit /health/ready
 * - Liveness probe hits /health (cheap, always available)
 * - Memory and uptime included for ops dashboards
 * - DB connectivity is the critical subsystem for this app
 */

const express = require('express');
const mongoose = require('mongoose');
const { HTTP_STATUS } = require('../constants');

const healthRouter = express.Router();

/** Shallow — process alive */
healthRouter.get('/', (_req, res) => {
  res.status(HTTP_STATUS.OK).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

/** Deep — subsystem checks */
healthRouter.get('/ready', async (_req, res) => {
  const checks = {};
  let healthy = true;

  // --- MongoDB ---
  try {
    const dbState = mongoose.connection.readyState;
    // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    if (dbState === 1) {
      await mongoose.connection.db.admin().ping();
      checks.database = { status: 'ok', latencyMs: 0 };
    } else {
      checks.database = { status: 'degraded', readyState: dbState };
      healthy = false;
    }
  } catch (err) {
    checks.database = { status: 'error', message: err.message };
    healthy = false;
  }

  // --- Memory ---
  const mem = process.memoryUsage();
  checks.memory = {
    rssBytes: mem.rss,
    heapUsedBytes: mem.heapUsed,
    heapTotalBytes: mem.heapTotal,
  };

  // --- Uptime ---
  checks.uptime = {
    seconds: Math.floor(process.uptime()),
  };

  const statusCode = healthy ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE;
  res.status(statusCode).json({
    status: healthy ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    checks,
  });
});

module.exports = healthRouter;
