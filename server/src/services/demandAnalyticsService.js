/**
 * Demand Analytics Service — Heatmap, Peak Detection, Trend Analysis.
 *
 * ═══════════════════════════════════════════════════════════════════
 * COMPONENT 1: CAPACITY HEATMAP
 * ═══════════════════════════════════════════════════════════════════
 * Generates a Vendor × TimeSlot grid showing real-time utilization.
 * Each cell contains: { currentOrders, maxOrders, capacityPercent, level }
 * Levels: IDLE → LOW → MODERATE → HIGH → CRITICAL (traffic-light UX).
 *
 * Complexity: O(V × S) lookups + O(1) per cell (pre-aggregated data).
 * One DB query returns all snapshots for the date; we pivot in memory.
 *
 * ═══════════════════════════════════════════════════════════════════
 * COMPONENT 2: PEAK DETECTION
 * ═══════════════════════════════════════════════════════════════════
 * Identifies two types of peaks:
 *
 * a) CHRONIC PEAK: A vendor/slot combo that has >PEAK_THRESHOLD%
 *    capacity on ≥CHRONIC_MIN_DAYS of the last CHRONIC_WINDOW days.
 *    → Action: Vendor should consider increasing capacity or menu variety.
 *
 * b) EMERGING PEAK: Capacity has been monotonically increasing for
 *    ≥EMERGING_CONSECUTIVE_DAYS consecutive days.
 *    → Action: Early warning — may become chronic if unaddressed.
 *
 * Complexity: O(V × S × W) where W = CHRONIC_WINDOW (constant ≤ 14).
 *
 * ═══════════════════════════════════════════════════════════════════
 * COMPONENT 3: TREND ANALYSIS
 * ═══════════════════════════════════════════════════════════════════
 * Computes:
 * - Linear regression slope over configurable window (direction + magnitude)
 * - Day-over-day percentage change
 * - Week-over-week comparison (same weekday)
 * - Moving average series for visualization
 *
 * Slope is computed via ordinary least squares (OLS) on day-indexed data.
 * Direction: RISING if slope > STABLE_THRESHOLD, FALLING if < -threshold.
 *
 * Complexity: O(N) per series, N = window size.
 * ═══════════════════════════════════════════════════════════════════
 */

const demandRepository = require('../repositories/demandRepository');
const timeSlotRepository = require('../repositories/timeSlotRepository');
const vendorRepository = require('../repositories/vendorRepository');
const { NotFoundError } = require('../errors');
const {
  CAPACITY_LEVEL,
  CAPACITY_THRESHOLDS,
  PEAK_DETECTION,
  TREND,
} = require('../constants');

// ─── COMPONENT 1: CAPACITY HEATMAP ──────────────────────────────

/**
 * Generate capacity heatmap for a specific date.
 *
 * Returns a structured grid: rows = time slots, columns = vendors.
 * Includes platform-level aggregates per slot.
 *
 * @param {string} [dateStr] - ISO date (defaults to today)
 * @returns {Promise<object>} - { date, slots: Array<{ slot, vendors, platformTotal }> }
 */
const getCapacityHeatmap = async (dateStr) => {
  const date = dateStr ? _toMidnightUTC(new Date(dateStr)) : _getTodayDate();

  // Single query: all snapshots for the date (populated)
  const snapshots = await demandRepository.findAllForDate(date);
  const activeSlots = await timeSlotRepository.findAllActive();

  // Index snapshots by slotId → vendorId for O(1) lookup
  const snapshotIndex = new Map();
  for (const snap of snapshots) {
    const slotKey = snap.timeSlotId?._id?.toString() || snap.timeSlotId?.toString();
    const vendorKey = snap.vendorId?._id?.toString() || snap.vendorId?.toString();
    if (!slotKey || !vendorKey) {
      continue;
    }
    if (!snapshotIndex.has(slotKey)) {
      snapshotIndex.set(slotKey, new Map());
    }
    snapshotIndex.get(slotKey).set(vendorKey, snap);
  }

  // Build heatmap grid
  const slots = activeSlots.map((slot) => {
    const slotId = slot._id.toString();
    const vendorSnapshots = snapshotIndex.get(slotId) || new Map();

    let platformOrders = 0;
    let platformRevenue = 0;
    const vendors = [];

    for (const [vendorId, snap] of vendorSnapshots) {
      const currentOrders = snap.totalOrders || 0;
      const maxOrders = slot.maxOrders;
      const capacityPercent = maxOrders
        ? Math.min(Math.round((currentOrders / maxOrders) * 100), 100)
        : null;
      const level = _getCapacityLevel(capacityPercent);

      vendors.push({
        vendorId,
        shopName: snap.vendorId?.shopName || null,
        currentOrders,
        totalRevenue: snap.totalRevenue || 0,
        maxOrders,
        capacityPercent,
        level,
      });

      platformOrders += currentOrders;
      platformRevenue += snap.totalRevenue || 0;
    }

    // Sort vendors by capacity descending (busiest first)
    vendors.sort((a, b) => (b.capacityPercent || 0) - (a.capacityPercent || 0));

    return {
      timeSlotId: slotId,
      label: slot.label,
      startTime: slot.startTime,
      endTime: slot.endTime,
      maxOrders: slot.maxOrders,
      vendors,
      platform: {
        totalOrders: platformOrders,
        totalRevenue: platformRevenue,
        vendorCount: vendors.length,
      },
    };
  });

  return { date, slots };
};

/**
 * Get vendor-specific heatmap for their slots on a date.
 *
 * @param {string} userId - Vendor's user ID
 * @param {string} [dateStr] - ISO date
 * @returns {Promise<object>}
 */
const getVendorHeatmap = async (userId, dateStr) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }

  const date = dateStr ? _toMidnightUTC(new Date(dateStr)) : _getTodayDate();
  const snapshots = await demandRepository.findByVendorAndDate(
    vendor._id.toString(),
    date
  );

  const slots = snapshots.map((snap) => {
    const slot = snap.timeSlotId;
    const currentOrders = snap.totalOrders || 0;
    const maxOrders = slot?.maxOrders || null;
    const capacityPercent = maxOrders
      ? Math.min(Math.round((currentOrders / maxOrders) * 100), 100)
      : null;

    return {
      timeSlotId: slot?._id?.toString() || snap.timeSlotId?.toString(),
      label: slot?.label,
      startTime: slot?.startTime,
      endTime: slot?.endTime,
      currentOrders,
      totalItems: snap.totalItems || 0,
      totalRevenue: snap.totalRevenue || 0,
      maxOrders,
      capacityPercent,
      level: _getCapacityLevel(capacityPercent),
      topItems: snap.topItems || [],
    };
  });

  return { vendorId: vendor._id.toString(), shopName: vendor.shopName, date, slots };
};

// ─── COMPONENT 2: PEAK DETECTION ────────────────────────────────

/**
 * Detect chronic and emerging peaks across all vendor/slot combinations.
 *
 * @returns {Promise<{ chronicPeaks: Array, emergingPeaks: Array, scannedAt: Date }>}
 */
const detectPeaks = async () => {
  const activeVendors = await vendorRepository.findActive();
  const activeSlots = await timeSlotRepository.findAllActive();

  const chronicPeaks = [];
  const emergingPeaks = [];

  for (const vendor of activeVendors) {
    for (const slot of activeSlots) {
      if (!slot.maxOrders) {
        continue; // Can't detect peaks for unlimited-capacity slots
      }

      const series = await demandRepository.findCapacitySeries(
        vendor._id.toString(),
        slot._id.toString(),
        PEAK_DETECTION.CHRONIC_WINDOW
      );

      if (series.length === 0) {
        continue;
      }

      // ── Chronic Peak Detection ──
      const peakDays = series.filter(
        (s) => (s.peakCapacityPercent || 0) >= PEAK_DETECTION.PEAK_THRESHOLD
      ).length;

      if (peakDays >= PEAK_DETECTION.CHRONIC_MIN_DAYS) {
        const avgCapacity = Math.round(
          series.reduce((sum, s) => sum + (s.peakCapacityPercent || 0), 0) / series.length
        );
        chronicPeaks.push({
          type: 'chronic',
          vendorId: vendor._id.toString(),
          shopName: vendor.shopName,
          timeSlotId: slot._id.toString(),
          slotLabel: slot.label,
          startTime: slot.startTime,
          endTime: slot.endTime,
          peakDays,
          windowDays: series.length,
          averageCapacityPercent: avgCapacity,
          severity: avgCapacity >= 95 ? 'critical' : 'warning',
        });
      }

      // ── Emerging Peak Detection ──
      if (series.length >= PEAK_DETECTION.EMERGING_CONSECUTIVE_DAYS) {
        const tail = series.slice(-PEAK_DETECTION.EMERGING_CONSECUTIVE_DAYS);
        let isMonotonicallyIncreasing = true;

        for (let i = 1; i < tail.length; i++) {
          if ((tail[i].peakCapacityPercent || 0) <= (tail[i - 1].peakCapacityPercent || 0)) {
            isMonotonicallyIncreasing = false;
            break;
          }
        }

        if (isMonotonicallyIncreasing) {
          const latestCapacity = tail[tail.length - 1].peakCapacityPercent || 0;
          const startCapacity = tail[0].peakCapacityPercent || 0;
          const growth = latestCapacity - startCapacity;

          emergingPeaks.push({
            type: 'emerging',
            vendorId: vendor._id.toString(),
            shopName: vendor.shopName,
            timeSlotId: slot._id.toString(),
            slotLabel: slot.label,
            startTime: slot.startTime,
            endTime: slot.endTime,
            consecutiveDays: tail.length,
            currentCapacityPercent: latestCapacity,
            growthPercent: growth,
            severity: latestCapacity >= PEAK_DETECTION.PEAK_THRESHOLD ? 'warning' : 'info',
          });
        }
      }
    }
  }

  // Sort by severity: critical first, then warning, then info
  const severityOrder = { critical: 0, warning: 1, info: 2 };
  chronicPeaks.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  emergingPeaks.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return {
    chronicPeaks,
    emergingPeaks,
    scannedAt: new Date(),
    config: {
      peakThreshold: PEAK_DETECTION.PEAK_THRESHOLD,
      chronicWindow: PEAK_DETECTION.CHRONIC_WINDOW,
      chronicMinDays: PEAK_DETECTION.CHRONIC_MIN_DAYS,
      emergingConsecutiveDays: PEAK_DETECTION.EMERGING_CONSECUTIVE_DAYS,
    },
  };
};

/**
 * Detect peaks for a specific vendor (for vendor dashboard alerts).
 *
 * @param {string} userId - Vendor's user ID
 * @returns {Promise<object>}
 */
const detectVendorPeaks = async (userId) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }

  const activeSlots = await timeSlotRepository.findAllActive();
  const alerts = [];

  for (const slot of activeSlots) {
    if (!slot.maxOrders) {
      continue;
    }

    const series = await demandRepository.findCapacitySeries(
      vendor._id.toString(),
      slot._id.toString(),
      PEAK_DETECTION.CHRONIC_WINDOW
    );

    if (series.length === 0) {
      continue;
    }

    const peakDays = series.filter(
      (s) => (s.peakCapacityPercent || 0) >= PEAK_DETECTION.PEAK_THRESHOLD
    ).length;

    if (peakDays >= PEAK_DETECTION.CHRONIC_MIN_DAYS) {
      alerts.push({
        type: 'chronic_peak',
        slotLabel: slot.label,
        timeSlotId: slot._id.toString(),
        peakDays,
        message: `Slot "${slot.label}" has been at ≥${PEAK_DETECTION.PEAK_THRESHOLD}% capacity for ${peakDays} of the last ${series.length} days. Consider increasing capacity.`,
      });
    }

    // Emerging
    if (series.length >= PEAK_DETECTION.EMERGING_CONSECUTIVE_DAYS) {
      const tail = series.slice(-PEAK_DETECTION.EMERGING_CONSECUTIVE_DAYS);
      let isRising = true;
      for (let i = 1; i < tail.length; i++) {
        if ((tail[i].peakCapacityPercent || 0) <= (tail[i - 1].peakCapacityPercent || 0)) {
          isRising = false;
          break;
        }
      }

      if (isRising) {
        alerts.push({
          type: 'emerging_peak',
          slotLabel: slot.label,
          timeSlotId: slot._id.toString(),
          currentCapacityPercent: tail[tail.length - 1].peakCapacityPercent || 0,
          message: `Slot "${slot.label}" demand is increasing for ${tail.length} consecutive days. Current capacity: ${tail[tail.length - 1].peakCapacityPercent || 0}%.`,
        });
      }
    }
  }

  return {
    vendorId: vendor._id.toString(),
    shopName: vendor.shopName,
    alerts,
    scannedAt: new Date(),
  };
};

// ─── COMPONENT 3: TREND ANALYSIS ────────────────────────────────

/**
 * Compute demand trend for a vendor + slot over a configurable window.
 *
 * Returns:
 * - Linear regression slope (orders/day)
 * - Direction: rising / falling / stable
 * - Day-over-day change
 * - Week-over-week comparison
 * - Moving average series for charting
 *
 * @param {string} userId - Vendor's user ID
 * @param {string} timeSlotId
 * @param {{ days?: number }} [options]
 * @returns {Promise<object>}
 */
const analyzeTrend = async (userId, timeSlotId, options = {}) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }

  const days = options.days || TREND.DEFAULT_WINDOW;
  const vendorId = vendor._id.toString();

  const endDate = _getTodayDate();
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - days);

  const series = await demandRepository.findByVendorSlotAndDateRange(
    vendorId,
    timeSlotId,
    startDate,
    endDate
  );

  if (series.length < 2) {
    return {
      vendorId,
      timeSlotId,
      days,
      direction: TREND.DIRECTION.STABLE,
      slope: 0,
      dataPoints: series.length,
      message: 'Insufficient data for trend analysis',
    };
  }

  // Extract order counts indexed by day offset
  const dataPoints = series.map((snap, idx) => ({
    dayIndex: idx,
    date: snap.date,
    totalOrders: snap.totalOrders,
  }));

  // Linear regression (OLS)
  const { slope, intercept } = _linearRegression(dataPoints);

  // Direction classification
  const direction = _classifyDirection(slope);

  // Day-over-day change
  const latest = dataPoints[dataPoints.length - 1];
  const previous = dataPoints[dataPoints.length - 2];
  const dayOverDayChange = latest.totalOrders - previous.totalOrders;
  const dayOverDayPercent = previous.totalOrders > 0
    ? Math.round((dayOverDayChange / previous.totalOrders) * 100)
    : null;

  // Week-over-week comparison (if enough data)
  let weekOverWeekChange = null;
  let weekOverWeekPercent = null;
  if (dataPoints.length >= 8) {
    const currentWeekAvg = _average(dataPoints.slice(-7).map((d) => d.totalOrders));
    const prevWeekAvg = _average(dataPoints.slice(-14, -7).map((d) => d.totalOrders));
    if (prevWeekAvg > 0) {
      weekOverWeekChange = Math.round(currentWeekAvg - prevWeekAvg);
      weekOverWeekPercent = Math.round(((currentWeekAvg - prevWeekAvg) / prevWeekAvg) * 100);
    }
  }

  // 3-day moving average series for smooth charting
  const movingAverageSeries = _computeMovingAverage(dataPoints, 3);

  return {
    vendorId,
    timeSlotId,
    days,
    direction,
    slope: Math.round(slope * 100) / 100,
    intercept: Math.round(intercept * 100) / 100,
    dataPoints: dataPoints.length,
    dayOverDay: {
      change: dayOverDayChange,
      percent: dayOverDayPercent,
      latestDate: latest.date,
      latestOrders: latest.totalOrders,
    },
    weekOverWeek: weekOverWeekChange !== null
      ? { change: weekOverWeekChange, percent: weekOverWeekPercent }
      : null,
    series: dataPoints.map((dp) => ({
      date: dp.date,
      orders: dp.totalOrders,
    })),
    movingAverage: movingAverageSeries,
  };
};

/**
 * Get platform-wide trend summary for admin dashboard.
 *
 * Aggregates trends across all active vendors and slots.
 *
 * @param {{ days?: number }} [options]
 * @returns {Promise<object>}
 */
const getPlatformTrendSummary = async (options = {}) => {
  const days = options.days || TREND.DEFAULT_WINDOW;
  const activeVendors = await vendorRepository.findActive();
  const activeSlots = await timeSlotRepository.findAllActive();

  const endDate = _getTodayDate();
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - days);

  const vendorSummaries = [];

  for (const vendor of activeVendors) {
    const slotTrends = [];

    for (const slot of activeSlots) {
      const series = await demandRepository.findByVendorSlotAndDateRange(
        vendor._id.toString(),
        slot._id.toString(),
        startDate,
        endDate
      );

      if (series.length < 2) {
        continue;
      }

      const dataPoints = series.map((snap, idx) => ({
        dayIndex: idx,
        totalOrders: snap.totalOrders,
      }));

      const { slope } = _linearRegression(dataPoints);
      const direction = _classifyDirection(slope);
      const totalOrders = dataPoints.reduce((s, d) => s + d.totalOrders, 0);

      slotTrends.push({
        timeSlotId: slot._id.toString(),
        slotLabel: slot.label,
        direction,
        slope: Math.round(slope * 100) / 100,
        totalOrders,
        dataPoints: dataPoints.length,
      });
    }

    if (slotTrends.length > 0) {
      vendorSummaries.push({
        vendorId: vendor._id.toString(),
        shopName: vendor.shopName,
        slots: slotTrends,
        overallDirection: _aggregateDirection(slotTrends),
      });
    }
  }

  return {
    days,
    startDate,
    endDate,
    vendors: vendorSummaries,
    summary: {
      totalVendors: vendorSummaries.length,
      risingCount: vendorSummaries.filter((v) => v.overallDirection === TREND.DIRECTION.RISING).length,
      fallingCount: vendorSummaries.filter((v) => v.overallDirection === TREND.DIRECTION.FALLING).length,
      stableCount: vendorSummaries.filter((v) => v.overallDirection === TREND.DIRECTION.STABLE).length,
    },
  };
};

// ─── Mathematical Helpers ────────────────────────────────────────

/**
 * Ordinary Least Squares (OLS) linear regression.
 *
 * Given data points { dayIndex, totalOrders }, fits y = slope * x + intercept.
 * Uses the direct formula (no matrix inversion needed for 1D):
 *
 *   slope = (n * Σ(x*y) - Σx * Σy) / (n * Σ(x²) - (Σx)²)
 *   intercept = (Σy - slope * Σx) / n
 *
 * @param {Array<{ dayIndex: number, totalOrders: number }>} dataPoints
 * @returns {{ slope: number, intercept: number }}
 * @private
 */
const _linearRegression = (dataPoints) => {
  const n = dataPoints.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;

  for (const { dayIndex, totalOrders } of dataPoints) {
    sumX += dayIndex;
    sumY += totalOrders;
    sumXY += dayIndex * totalOrders;
    sumX2 += dayIndex * dayIndex;
  }

  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) {
    return { slope: 0, intercept: sumY / n };
  }

  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;

  return { slope, intercept };
};

/**
 * Classify trend direction based on slope.
 * @param {number} slope
 * @returns {string}
 * @private
 */
const _classifyDirection = (slope) => {
  if (slope > TREND.STABLE_THRESHOLD) {
    return TREND.DIRECTION.RISING;
  }
  if (slope < -TREND.STABLE_THRESHOLD) {
    return TREND.DIRECTION.FALLING;
  }
  return TREND.DIRECTION.STABLE;
};

/**
 * Aggregate direction across multiple slot trends.
 * Returns the majority direction, or STABLE on tie.
 * @param {Array<{ direction: string }>} slotTrends
 * @returns {string}
 * @private
 */
const _aggregateDirection = (slotTrends) => {
  const counts = { rising: 0, falling: 0, stable: 0 };
  for (const st of slotTrends) {
    counts[st.direction] = (counts[st.direction] || 0) + 1;
  }

  if (counts.rising > counts.falling && counts.rising > counts.stable) {
    return TREND.DIRECTION.RISING;
  }
  if (counts.falling > counts.rising && counts.falling > counts.stable) {
    return TREND.DIRECTION.FALLING;
  }
  return TREND.DIRECTION.STABLE;
};

/**
 * Compute N-day moving average series.
 * @param {Array<{ date: Date, totalOrders: number }>} dataPoints
 * @param {number} windowSize
 * @returns {Array<{ date: Date, average: number }>}
 * @private
 */
const _computeMovingAverage = (dataPoints, windowSize) => {
  if (dataPoints.length < windowSize) {
    return [];
  }

  const result = [];
  for (let i = windowSize - 1; i < dataPoints.length; i++) {
    let sum = 0;
    for (let j = i - windowSize + 1; j <= i; j++) {
      sum += dataPoints[j].totalOrders;
    }
    result.push({
      date: dataPoints[i].date,
      average: Math.round((sum / windowSize) * 100) / 100,
    });
  }

  return result;
};

/**
 * Compute arithmetic mean.
 * @param {Array<number>} values
 * @returns {number}
 * @private
 */
const _average = (values) => {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, v) => sum + v, 0) / values.length;
};

// ─── Utility Functions ───────────────────────────────────────────

/**
 * Get capacity level label from percentage.
 * @param {number|null} capacityPercent
 * @returns {string}
 * @private
 */
const _getCapacityLevel = (capacityPercent) => {
  if (capacityPercent === null || capacityPercent === undefined) {
    return CAPACITY_LEVEL.IDLE; // No capacity limit configured
  }
  if (capacityPercent <= CAPACITY_THRESHOLDS.IDLE_MAX) {
    return CAPACITY_LEVEL.IDLE;
  }
  if (capacityPercent <= CAPACITY_THRESHOLDS.LOW_MAX) {
    return CAPACITY_LEVEL.LOW;
  }
  if (capacityPercent <= CAPACITY_THRESHOLDS.MODERATE_MAX) {
    return CAPACITY_LEVEL.MODERATE;
  }
  if (capacityPercent <= CAPACITY_THRESHOLDS.HIGH_MAX) {
    return CAPACITY_LEVEL.HIGH;
  }
  return CAPACITY_LEVEL.CRITICAL;
};

/**
 * Get today's date at midnight UTC.
 * @returns {Date}
 * @private
 */
const _getTodayDate = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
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

module.exports = {
  // Heatmap
  getCapacityHeatmap,
  getVendorHeatmap,
  // Peak Detection
  detectPeaks,
  detectVendorPeaks,
  // Trend Analysis
  analyzeTrend,
  getPlatformTrendSummary,
};
