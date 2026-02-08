/**
 * Demand & analytics route definitions.
 *
 * Route design:
 *   - Vendor: own demand, forecast, heatmap, peaks, trends
 *   - Admin: platform-wide demand, forecast, heatmap, peaks, trends
 *
 * All routes require authentication. Role-based access is enforced
 * per route to separate vendor-scoped from admin-scoped endpoints.
 */

const { Router } = require('express');
const demandController = require('../controllers/demandController');
const { authenticate, authorize } = require('../middleware');
const { ROLES } = require('../constants');

const router = Router();

// All demand routes require authentication
router.use(authenticate);

// ─── Vendor-scoped demand routes ─────────────────────────────────

router.get(
  '/vendor/today',
  authorize(ROLES.VENDOR),
  demandController.getVendorDemandToday
);

router.get(
  '/vendor/trend',
  authorize(ROLES.VENDOR),
  demandController.getVendorDemandTrend
);

router.get(
  '/forecast/vendor',
  authorize(ROLES.VENDOR),
  demandController.getVendorForecast
);

router.get(
  '/heatmap/vendor',
  authorize(ROLES.VENDOR),
  demandController.getVendorHeatmap
);

router.get(
  '/peaks/vendor',
  authorize(ROLES.VENDOR),
  demandController.getVendorPeakAlerts
);

router.get(
  '/trends/vendor',
  authorize(ROLES.VENDOR),
  demandController.getVendorTrendAnalysis
);

// ─── Admin-scoped demand routes ──────────────────────────────────

router.get(
  '/platform',
  authorize(ROLES.ADMIN),
  demandController.getPlatformDemand
);

router.get(
  '/forecast/platform',
  authorize(ROLES.ADMIN),
  demandController.getPlatformForecast
);

router.get(
  '/heatmap',
  authorize(ROLES.ADMIN),
  demandController.getCapacityHeatmap
);

router.get(
  '/peaks',
  authorize(ROLES.ADMIN),
  demandController.detectPeaks
);

router.get(
  '/trends/platform',
  authorize(ROLES.ADMIN),
  demandController.getPlatformTrendSummary
);

module.exports = router;
