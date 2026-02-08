/**
 * Demand forecasting & analytics configuration.
 *
 * All thresholds and tuning parameters for the smart demand engine
 * are centralized here. This enables ops to adjust without code changes
 * and makes the algorithm's assumptions explicit and auditable.
 *
 * Design note: Every constant is documented with WHY that value was
 * chosen, so future developers can make informed adjustments.
 */

/**
 * Forecasting parameters.
 *
 * Algorithm: Weighted Day-of-Week Moving Average (WDoW-MA)
 * - Collects same-weekday data from prior weeks
 * - Applies exponential decay: recent weeks weighted heavier
 * - Falls back to simple MA when same-weekday data is sparse
 */
const FORECAST = Object.freeze({
  /**
   * Number of past weeks to look at for same-weekday data.
   * 4 weeks captures monthly patterns while staying responsive
   * to recent changes. 8+ weeks would over-smooth seasonal shifts.
   */
  LOOKBACK_WEEKS: 4,

  /**
   * Minimum same-weekday data points required to use WDoW-MA.
   * Below this, we fall back to simple MA of recent days.
   * 2 means we need at least 2 prior same-weekdays.
   */
  MIN_WEEKDAY_SAMPLES: 2,

  /**
   * Number of recent days for fallback simple moving average.
   * When same-weekday data is insufficient, we use the last N days.
   * 7 covers a full week, smoothing daily variation.
   */
  FALLBACK_DAYS: 7,

  /**
   * Exponential decay base for weighting same-weekday samples.
   * Weight_i = DECAY_BASE ^ (LOOKBACK_WEEKS - i) where i=0 is oldest.
   * 2.0 means each newer week is 2× more important than the prior.
   *   - 1.5: mild recency bias (conservative)
   *   - 2.0: moderate recency bias (balanced — our default)
   *   - 3.0: strong recency bias (volatile environments)
   */
  DECAY_BASE: 2.0,

  /**
   * Confidence score interpretation:
   *   >= HIGH:   Sufficient data, reliable prediction
   *   >= MEDIUM: Some data, reasonable estimate
   *   < MEDIUM:  Sparse data, treat as rough estimate
   * Based on data availability ratio and sample count.
   */
  CONFIDENCE_HIGH: 0.8,
  CONFIDENCE_MEDIUM: 0.5,
});

/**
 * Capacity utilization levels for heatmap display.
 *
 * Thresholds aligned with traffic-light UX patterns:
 *   IDLE     → grey   (no activity)
 *   LOW      → green  (plenty of room)
 *   MODERATE → yellow (filling up)
 *   HIGH     → orange (approaching limits, warn vendors)
 *   CRITICAL → red    (at or near capacity, may need intervention)
 */
const CAPACITY_LEVEL = Object.freeze({
  IDLE: 'idle',
  LOW: 'low',
  MODERATE: 'moderate',
  HIGH: 'high',
  CRITICAL: 'critical',
});

const CAPACITY_THRESHOLDS = Object.freeze({
  /** 0% utilization */
  IDLE_MAX: 0,
  /** 1–30% utilization */
  LOW_MAX: 30,
  /** 31–60% utilization */
  MODERATE_MAX: 60,
  /** 61–85% utilization */
  HIGH_MAX: 85,
  /** 86–100% utilization */
  // Anything above HIGH_MAX is CRITICAL
});

/**
 * Peak detection parameters.
 */
const PEAK_DETECTION = Object.freeze({
  /**
   * Capacity percentage above which a slot is considered "at peak".
   * 80% aligns with the principle of flagging issues BEFORE they
   * become critical (not at 100%).
   */
  PEAK_THRESHOLD: 80,

  /**
   * Window in days for chronic peak detection.
   * We look at the last CHRONIC_WINDOW days.
   */
  CHRONIC_WINDOW: 7,

  /**
   * Minimum days within CHRONIC_WINDOW that must exceed PEAK_THRESHOLD
   * to classify as a "chronic peak". 5 of 7 days (≈71%) means it's
   * a consistent pattern, not a one-off spike.
   */
  CHRONIC_MIN_DAYS: 5,

  /**
   * Number of consecutive days of monotonic capacity increase
   * to flag as an "emerging peak". 3 days is a meaningful trend
   * without being overly sensitive to noise.
   */
  EMERGING_CONSECUTIVE_DAYS: 3,
});

/**
 * Trend analysis parameters.
 */
const TREND = Object.freeze({
  /**
   * Default window (days) for trend line computation.
   * 7 days smooths daily noise while remaining responsive.
   */
  DEFAULT_WINDOW: 7,

  /**
   * Slope threshold for direction classification (per-day change).
   * If |slope| < STABLE_THRESHOLD, direction = STABLE.
   * 0.5 orders/day is noise for most campus food operations.
   */
  STABLE_THRESHOLD: 0.5,

  /**
   * Direction labels returned in analytics.
   */
  DIRECTION: Object.freeze({
    RISING: 'rising',
    FALLING: 'falling',
    STABLE: 'stable',
  }),
});

module.exports = {
  FORECAST,
  CAPACITY_LEVEL,
  CAPACITY_THRESHOLDS,
  PEAK_DETECTION,
  TREND,
};
