/**
 * Demand Forecast Service — Weighted Day-of-Week Moving Average (WDoW-MA).
 *
 * ═══════════════════════════════════════════════════════════════════
 * ALGORITHM: Weighted Day-of-Week Moving Average
 * ═══════════════════════════════════════════════════════════════════
 *
 * Insight: Campus food demand has strong day-of-week periodicity.
 * Monday lunch demand correlates more with past Mondays than with
 * the previous Sunday. This algorithm exploits that structure.
 *
 * For a given (vendor, slot, targetDay), where targetDay is a Wednesday:
 *
 *   1. Collect totalOrders from the last LOOKBACK_WEEKS Wednesdays
 *      (4 data points by default)
 *
 *   2. Assign exponential decay weights:
 *      Week -1 (most recent): 2^3 = 8
 *      Week -2:               2^2 = 4
 *      Week -3:               2^1 = 2
 *      Week -4 (oldest):      2^0 = 1
 *      Sum = 15
 *
 *   3. Normalized weights: [1/15, 2/15, 4/15, 8/15]
 *
 *   4. forecast = Σ(weight_i × orders_i)
 *
 * FALLBACK: If fewer than MIN_WEEKDAY_SAMPLES same-weekday points exist,
 * fall back to simple moving average of last FALLBACK_DAYS days.
 *
 * CONFIDENCE: Based on data availability:
 *   score = availableSamples / expectedSamples
 *   Clamped to [0, 1], labeled HIGH / MEDIUM / LOW.
 *
 * COMPLEXITY:
 *   - Per-prediction: O(W) where W = LOOKBACK_WEEKS (constant, ≤8)
 *   - DB query: 1 indexed query per prediction (compound index hit)
 *   - Full vendor forecast (all slots): O(S) predictions, S = active slots
 *
 * WHY NOT ML?
 *   - Campus food operations have 10 vendors × 6 slots = 60 series.
 *     ML needs thousands of samples per series to generalize.
 *   - WDoW-MA works well with as few as 2 data points.
 *   - Fully deterministic: no training pipeline, no model drift, no GPU.
 *   - Transparent: vendors can understand "based on last 4 Mondays".
 * ═══════════════════════════════════════════════════════════════════
 */

const demandRepository = require('../repositories/demandRepository');
const timeSlotRepository = require('../repositories/timeSlotRepository');
const vendorRepository = require('../repositories/vendorRepository');
const { NotFoundError } = require('../errors');
const { FORECAST } = require('../constants');

/**
 * Generate demand forecast for a vendor across all active time slots.
 *
 * @param {string} userId - Vendor's user ID (from auth token)
 * @param {string} [targetDateStr] - ISO date to predict for (default: tomorrow)
 * @returns {Promise<{ targetDate: Date, forecasts: Array<object> }>}
 */
const forecastVendorDemand = async (userId, targetDateStr) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }

  const targetDate = targetDateStr
    ? _toMidnightUTC(new Date(targetDateStr))
    : _tomorrowMidnightUTC();

  const activeSlots = await timeSlotRepository.findAllActive();

  const forecasts = [];
  for (const slot of activeSlots) {
    const prediction = await _predictForSlot(
      vendor._id.toString(),
      slot._id.toString(),
      targetDate,
      slot.maxOrders
    );
    forecasts.push({
      timeSlotId: slot._id.toString(),
      label: slot.label,
      startTime: slot.startTime,
      endTime: slot.endTime,
      maxOrders: slot.maxOrders,
      ...prediction,
    });
  }

  return { targetDate, forecasts };
};

/**
 * Generate platform-wide forecast for all vendors across all slots.
 * Used by admin to plan campus-level resource allocation.
 *
 * @param {string} [targetDateStr] - ISO date to predict for
 * @returns {Promise<{ targetDate: Date, vendors: Array<object> }>}
 */
const forecastPlatformDemand = async (targetDateStr) => {
  const targetDate = targetDateStr
    ? _toMidnightUTC(new Date(targetDateStr))
    : _tomorrowMidnightUTC();

  const activeVendors = await vendorRepository.findActive();
  const activeSlots = await timeSlotRepository.findAllActive();

  const vendors = [];
  for (const vendor of activeVendors) {
    const slotForecasts = [];
    for (const slot of activeSlots) {
      const prediction = await _predictForSlot(
        vendor._id.toString(),
        slot._id.toString(),
        targetDate,
        slot.maxOrders
      );
      slotForecasts.push({
        timeSlotId: slot._id.toString(),
        label: slot.label,
        startTime: slot.startTime,
        endTime: slot.endTime,
        maxOrders: slot.maxOrders,
        ...prediction,
      });
    }

    vendors.push({
      vendorId: vendor._id.toString(),
      shopName: vendor.shopName,
      forecasts: slotForecasts,
    });
  }

  return { targetDate, vendors };
};

// ─── Core Prediction Engine ──────────────────────────────────────

/**
 * Predict demand for a single (vendor, slot, date) tuple.
 *
 * @param {string} vendorId
 * @param {string} timeSlotId
 * @param {Date} targetDate - Midnight UTC date to forecast
 * @param {number|null} maxOrders - Slot capacity (null = unlimited)
 * @returns {Promise<object>} - { predictedOrders, confidence, method, dataPoints, forecastCapacityPercent }
 * @private
 */
const _predictForSlot = async (vendorId, timeSlotId, targetDate, maxOrders) => {
  // Step 1: Try Weighted Day-of-Week MA
  const weekdayData = await _getSameWeekdayData(vendorId, timeSlotId, targetDate);

  if (weekdayData.length >= FORECAST.MIN_WEEKDAY_SAMPLES) {
    return _weightedDayOfWeekMA(weekdayData, targetDate, maxOrders);
  }

  // Step 2: Fallback to simple MA of recent days
  const recentData = await _getRecentDaysData(vendorId, timeSlotId, targetDate);

  if (recentData.length > 0) {
    return _simpleMovingAverage(recentData, maxOrders);
  }

  // Step 3: No data at all — new vendor/slot combination
  return {
    predictedOrders: 0,
    confidence: 0,
    confidenceLabel: 'none',
    method: 'no_data',
    dataPoints: 0,
    forecastCapacityPercent: null,
  };
};

/**
 * Compute Weighted Day-of-Week Moving Average.
 *
 * @param {Array<{ date: Date, totalOrders: number }>} weekdayData - Same-weekday snapshots, oldest first
 * @param {Date} targetDate
 * @param {number|null} maxOrders
 * @returns {object}
 * @private
 */
const _weightedDayOfWeekMA = (weekdayData, targetDate, maxOrders) => {
  const n = weekdayData.length;

  // Assign exponential decay weights (newest = highest)
  let weightSum = 0;
  const weights = weekdayData.map((_, idx) => {
    const w = Math.pow(FORECAST.DECAY_BASE, idx); // oldest=0 → smallest
    weightSum += w;
    return w;
  });

  // Weighted sum
  let weightedTotal = 0;
  for (let i = 0; i < n; i++) {
    weightedTotal += (weights[i] / weightSum) * weekdayData[i].totalOrders;
  }

  const predictedOrders = Math.round(weightedTotal);

  // Confidence based on data availability
  const confidence = Math.min(n / FORECAST.LOOKBACK_WEEKS, 1);
  const confidenceLabel = _getConfidenceLabel(confidence);

  // Capacity projection
  const forecastCapacityPercent = maxOrders
    ? Math.min(Math.round((predictedOrders / maxOrders) * 100), 100)
    : null;

  return {
    predictedOrders,
    confidence: Math.round(confidence * 100) / 100,
    confidenceLabel,
    method: 'weighted_day_of_week_ma',
    dataPoints: n,
    forecastCapacityPercent,
    weekday: _getWeekdayName(targetDate),
  };
};

/**
 * Compute simple moving average from recent days.
 *
 * @param {Array<{ totalOrders: number }>} recentData
 * @param {number|null} maxOrders
 * @returns {object}
 * @private
 */
const _simpleMovingAverage = (recentData, maxOrders) => {
  const sum = recentData.reduce((acc, s) => acc + s.totalOrders, 0);
  const predictedOrders = Math.round(sum / recentData.length);

  // Lower confidence for fallback method
  const confidence = Math.min(
    (recentData.length / FORECAST.FALLBACK_DAYS) * 0.7, // Cap at 0.7 for fallback
    0.7
  );
  const confidenceLabel = _getConfidenceLabel(confidence);

  const forecastCapacityPercent = maxOrders
    ? Math.min(Math.round((predictedOrders / maxOrders) * 100), 100)
    : null;

  return {
    predictedOrders,
    confidence: Math.round(confidence * 100) / 100,
    confidenceLabel,
    method: 'simple_moving_average',
    dataPoints: recentData.length,
    forecastCapacityPercent,
  };
};

// ─── Data Collection Helpers ─────────────────────────────────────

/**
 * Collect same-weekday snapshots for the past LOOKBACK_WEEKS weeks.
 *
 * Example: If target is Wednesday Feb 11, collects snapshots for
 * Wed Feb 4, Wed Jan 28, Wed Jan 21, Wed Jan 14.
 *
 * @param {string} vendorId
 * @param {string} timeSlotId
 * @param {Date} targetDate
 * @returns {Promise<Array<{ date: Date, totalOrders: number }>>}
 * @private
 */
const _getSameWeekdayData = async (vendorId, timeSlotId, targetDate) => {
  const dates = [];
  for (let w = 1; w <= FORECAST.LOOKBACK_WEEKS; w++) {
    const d = new Date(targetDate);
    d.setDate(d.getDate() - (w * 7));
    dates.push(_toMidnightUTC(d));
  }

  return demandRepository.findByVendorSlotAndDates(vendorId, timeSlotId, dates);
};

/**
 * Collect snapshots for the most recent FALLBACK_DAYS days.
 *
 * @param {string} vendorId
 * @param {string} timeSlotId
 * @param {Date} targetDate
 * @returns {Promise<Array>}
 * @private
 */
const _getRecentDaysData = async (vendorId, timeSlotId, targetDate) => {
  const startDate = new Date(targetDate);
  startDate.setDate(startDate.getDate() - FORECAST.FALLBACK_DAYS);

  const endDate = new Date(targetDate);
  endDate.setDate(endDate.getDate() - 1); // Up to yesterday

  return demandRepository.findByVendorSlotAndDateRange(
    vendorId,
    timeSlotId,
    _toMidnightUTC(startDate),
    _toMidnightUTC(endDate)
  );
};

// ─── Utility Functions ───────────────────────────────────────────

/**
 * Get confidence label from numeric score.
 * @param {number} score - 0 to 1
 * @returns {string}
 * @private
 */
const _getConfidenceLabel = (score) => {
  if (score >= FORECAST.CONFIDENCE_HIGH) {
    return 'high';
  }
  if (score >= FORECAST.CONFIDENCE_MEDIUM) {
    return 'medium';
  }
  return 'low';
};

/**
 * Get weekday name from a date.
 * @param {Date} date
 * @returns {string}
 * @private
 */
const _getWeekdayName = (date) => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[date.getUTCDay()];
};

/**
 * Normalize a date to midnight UTC.
 * @param {Date} date
 * @returns {Date}
 * @private
 */
const _toMidnightUTC = (date) => {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
};

/**
 * Get tomorrow at midnight UTC.
 * @returns {Date}
 * @private
 */
const _tomorrowMidnightUTC = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return _toMidnightUTC(tomorrow);
};

module.exports = {
  forecastVendorDemand,
  forecastPlatformDemand,
};
