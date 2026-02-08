/**
 * Demand controller — thin HTTP boundary for demand analytics.
 *
 * Covers three domains:
 *   1. Raw demand snapshots (from Step 4 demandService)
 *   2. Demand forecasting (from Step 5 demandForecastService)
 *   3. Analytics: heatmap, peaks, trends (from Step 5 demandAnalyticsService)
 *
 * Endpoints:
 *   GET  /api/v1/demand/vendor/today       — Vendor's demand for today
 *   GET  /api/v1/demand/vendor/trend       — Vendor's demand trend
 *   GET  /api/v1/demand/platform           — Admin: platform-wide demand
 *   GET  /api/v1/demand/forecast/vendor    — Vendor's demand forecast
 *   GET  /api/v1/demand/forecast/platform  — Admin: platform forecast
 *   GET  /api/v1/demand/heatmap            — Admin: capacity heatmap
 *   GET  /api/v1/demand/heatmap/vendor     — Vendor's own heatmap
 *   GET  /api/v1/demand/peaks              — Admin: peak detection
 *   GET  /api/v1/demand/peaks/vendor       — Vendor's peak alerts
 *   GET  /api/v1/demand/trends/vendor      — Vendor's trend analysis per slot
 *   GET  /api/v1/demand/trends/platform    — Admin: platform trend summary
 */

const demandService = require('../services/demandService');
const demandForecastService = require('../services/demandForecastService');
const demandAnalyticsService = require('../services/demandAnalyticsService');
const { toDemandListDTO } = require('../dto/demand.dto');
const {
  toVendorForecastDTO,
  toPlatformForecastDTO,
  toHeatmapDTO,
  toVendorHeatmapDTO,
  toPeakDetectionDTO,
  toVendorPeakAlertsDTO,
  toTrendAnalysisDTO,
  toPlatformTrendDTO,
} = require('../dto/demandAnalytics.dto');
const { sendSuccess } = require('../utils/responseHelper');
const { HTTP_STATUS } = require('../constants');

// ─── Raw Demand Snapshots ────────────────────────────────────────

/**
 * GET /api/v1/demand/vendor/today
 * Vendor: demand snapshots for today (or specified date).
 */
const getVendorDemandToday = async (req, res, next) => {
  try {
    const snapshots = await demandService.getVendorDemand(
      req.user.userId,
      req.query.date
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Vendor demand retrieved',
      data: toDemandListDTO(snapshots),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/demand/vendor/trend
 * Vendor: demand trend over a date range.
 */
const getVendorDemandTrend = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const snapshots = await demandService.getVendorDemandTrend(
      req.user.userId,
      startDate,
      endDate
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Vendor demand trend retrieved',
      data: toDemandListDTO(snapshots),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/demand/platform
 * Admin: platform-wide demand for a date.
 */
const getPlatformDemand = async (req, res, next) => {
  try {
    const snapshots = await demandService.getPlatformDemand(req.query.date);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Platform demand retrieved',
      data: toDemandListDTO(snapshots),
    });
  } catch (error) {
    return next(error);
  }
};

// ─── Forecasting ─────────────────────────────────────────────────

/**
 * GET /api/v1/demand/forecast/vendor
 * Vendor: demand forecast for their slots.
 */
const getVendorForecast = async (req, res, next) => {
  try {
    const result = await demandForecastService.forecastVendorDemand(
      req.user.userId,
      req.query.date
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Vendor forecast generated',
      data: toVendorForecastDTO(result),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/demand/forecast/platform
 * Admin: platform-wide forecast.
 */
const getPlatformForecast = async (req, res, next) => {
  try {
    const result = await demandForecastService.forecastPlatformDemand(
      req.query.date
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Platform forecast generated',
      data: toPlatformForecastDTO(result),
    });
  } catch (error) {
    return next(error);
  }
};

// ─── Capacity Heatmap ────────────────────────────────────────────

/**
 * GET /api/v1/demand/heatmap
 * Admin: full capacity heatmap across all vendors and slots.
 */
const getCapacityHeatmap = async (req, res, next) => {
  try {
    const heatmap = await demandAnalyticsService.getCapacityHeatmap(
      req.query.date
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Capacity heatmap generated',
      data: toHeatmapDTO(heatmap),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/demand/heatmap/vendor
 * Vendor: own capacity heatmap.
 */
const getVendorHeatmap = async (req, res, next) => {
  try {
    const heatmap = await demandAnalyticsService.getVendorHeatmap(
      req.user.userId,
      req.query.date
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Vendor heatmap generated',
      data: toVendorHeatmapDTO(heatmap),
    });
  } catch (error) {
    return next(error);
  }
};

// ─── Peak Detection ──────────────────────────────────────────────

/**
 * GET /api/v1/demand/peaks
 * Admin: platform-wide peak detection.
 */
const detectPeaks = async (_req, res, next) => {
  try {
    const peaks = await demandAnalyticsService.detectPeaks();
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Peak detection complete',
      data: toPeakDetectionDTO(peaks),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/demand/peaks/vendor
 * Vendor: own peak alerts.
 */
const getVendorPeakAlerts = async (req, res, next) => {
  try {
    const result = await demandAnalyticsService.detectVendorPeaks(
      req.user.userId
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Vendor peak alerts retrieved',
      data: toVendorPeakAlertsDTO(result),
    });
  } catch (error) {
    return next(error);
  }
};

// ─── Trend Analysis ──────────────────────────────────────────────

/**
 * GET /api/v1/demand/trends/vendor
 * Vendor: trend analysis for a specific slot.
 */
const getVendorTrendAnalysis = async (req, res, next) => {
  try {
    const { timeSlotId, days } = req.query;
    const result = await demandAnalyticsService.analyzeTrend(
      req.user.userId,
      timeSlotId,
      { days: days ? parseInt(days, 10) : undefined }
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Trend analysis complete',
      data: toTrendAnalysisDTO(result),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/demand/trends/platform
 * Admin: platform-wide trend summary.
 */
const getPlatformTrendSummary = async (req, res, next) => {
  try {
    const { days } = req.query;
    const result = await demandAnalyticsService.getPlatformTrendSummary(
      { days: days ? parseInt(days, 10) : undefined }
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Platform trend summary generated',
      data: toPlatformTrendDTO(result),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  // Raw demand
  getVendorDemandToday,
  getVendorDemandTrend,
  getPlatformDemand,
  // Forecasting
  getVendorForecast,
  getPlatformForecast,
  // Heatmap
  getCapacityHeatmap,
  getVendorHeatmap,
  // Peaks
  detectPeaks,
  getVendorPeakAlerts,
  // Trends
  getVendorTrendAnalysis,
  getPlatformTrendSummary,
};
