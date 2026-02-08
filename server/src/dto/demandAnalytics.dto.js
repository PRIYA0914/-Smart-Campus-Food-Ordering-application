/**
 * Demand Analytics Data Transfer Objects.
 *
 * Shapes output from the forecast and analytics services
 * into clean API response structures. Keeps internal computation
 * artifacts out of the HTTP response.
 */

// ─── Forecast DTOs ───────────────────────────────────────────────

/**
 * Shape a single slot forecast for API response.
 * @param {object} forecast - Raw forecast object from forecastService
 * @returns {object}
 */
const toSlotForecastDTO = (forecast) => ({
  timeSlotId: forecast.timeSlotId,
  label: forecast.label,
  startTime: forecast.startTime,
  endTime: forecast.endTime,
  maxOrders: forecast.maxOrders,
  prediction: {
    orders: forecast.predictedOrders,
    capacityPercent: forecast.forecastCapacityPercent,
    confidence: forecast.confidence,
    confidenceLabel: forecast.confidenceLabel,
    method: forecast.method,
    dataPoints: forecast.dataPoints,
    weekday: forecast.weekday || null,
  },
});

/**
 * Shape vendor forecast response.
 * @param {object} result - { targetDate, forecasts }
 * @returns {object}
 */
const toVendorForecastDTO = (result) => ({
  targetDate: result.targetDate,
  forecasts: result.forecasts.map(toSlotForecastDTO),
  summary: {
    totalPredictedOrders: result.forecasts.reduce(
      (sum, f) => sum + f.predictedOrders, 0
    ),
    highCapacitySlots: result.forecasts.filter(
      (f) => f.forecastCapacityPercent !== null && f.forecastCapacityPercent >= 80
    ).length,
    averageConfidence: result.forecasts.length > 0
      ? Math.round(
        (result.forecasts.reduce((s, f) => s + f.confidence, 0)
          / result.forecasts.length) * 100
      ) / 100
      : 0,
  },
});

/**
 * Shape platform-wide forecast response.
 * @param {object} result - { targetDate, vendors }
 * @returns {object}
 */
const toPlatformForecastDTO = (result) => {
  let totalPredicted = 0;
  let totalHighCapacity = 0;

  const vendors = result.vendors.map((v) => {
    const vendorPredicted = v.forecasts.reduce((s, f) => s + f.predictedOrders, 0);
    const vendorHighCap = v.forecasts.filter(
      (f) => f.forecastCapacityPercent !== null && f.forecastCapacityPercent >= 80
    ).length;

    totalPredicted += vendorPredicted;
    totalHighCapacity += vendorHighCap;

    return {
      vendorId: v.vendorId,
      shopName: v.shopName,
      forecasts: v.forecasts.map(toSlotForecastDTO),
      vendorSummary: {
        totalPredictedOrders: vendorPredicted,
        highCapacitySlots: vendorHighCap,
      },
    };
  });

  return {
    targetDate: result.targetDate,
    vendors,
    platformSummary: {
      totalVendors: vendors.length,
      totalPredictedOrders: totalPredicted,
      highCapacitySlots: totalHighCapacity,
    },
  };
};

// ─── Heatmap DTOs ────────────────────────────────────────────────

/**
 * Shape capacity heatmap response.
 * @param {object} heatmap - { date, slots }
 * @returns {object}
 */
const toHeatmapDTO = (heatmap) => ({
  date: heatmap.date,
  slots: heatmap.slots.map((slot) => ({
    timeSlotId: slot.timeSlotId,
    label: slot.label,
    startTime: slot.startTime,
    endTime: slot.endTime,
    maxOrders: slot.maxOrders,
    vendors: slot.vendors.map((v) => ({
      vendorId: v.vendorId,
      shopName: v.shopName,
      currentOrders: v.currentOrders,
      totalRevenue: v.totalRevenue,
      maxOrders: v.maxOrders,
      capacityPercent: v.capacityPercent,
      level: v.level,
    })),
    platform: slot.platform,
  })),
});

/**
 * Shape vendor-specific heatmap response.
 * @param {object} heatmap - { vendorId, shopName, date, slots }
 * @returns {object}
 */
const toVendorHeatmapDTO = (heatmap) => ({
  vendorId: heatmap.vendorId,
  shopName: heatmap.shopName,
  date: heatmap.date,
  slots: heatmap.slots.map((slot) => ({
    timeSlotId: slot.timeSlotId,
    label: slot.label,
    startTime: slot.startTime,
    endTime: slot.endTime,
    currentOrders: slot.currentOrders,
    totalItems: slot.totalItems,
    totalRevenue: slot.totalRevenue,
    maxOrders: slot.maxOrders,
    capacityPercent: slot.capacityPercent,
    level: slot.level,
    topItems: slot.topItems,
  })),
});

// ─── Peak Detection DTOs ─────────────────────────────────────────

/**
 * Shape peak detection response.
 * @param {object} peaks - { chronicPeaks, emergingPeaks, scannedAt, config }
 * @returns {object}
 */
const toPeakDetectionDTO = (peaks) => ({
  chronicPeaks: peaks.chronicPeaks.map((p) => ({
    type: p.type,
    severity: p.severity,
    vendorId: p.vendorId,
    shopName: p.shopName,
    timeSlotId: p.timeSlotId,
    slotLabel: p.slotLabel,
    time: `${p.startTime}–${p.endTime}`,
    peakDays: p.peakDays,
    windowDays: p.windowDays,
    averageCapacityPercent: p.averageCapacityPercent,
  })),
  emergingPeaks: peaks.emergingPeaks.map((p) => ({
    type: p.type,
    severity: p.severity,
    vendorId: p.vendorId,
    shopName: p.shopName,
    timeSlotId: p.timeSlotId,
    slotLabel: p.slotLabel,
    time: `${p.startTime}–${p.endTime}`,
    consecutiveDays: p.consecutiveDays,
    currentCapacityPercent: p.currentCapacityPercent,
    growthPercent: p.growthPercent,
  })),
  totalAlerts: peaks.chronicPeaks.length + peaks.emergingPeaks.length,
  scannedAt: peaks.scannedAt,
  config: peaks.config,
});

/**
 * Shape vendor-specific peak alerts response.
 * @param {object} result - { vendorId, shopName, alerts, scannedAt }
 * @returns {object}
 */
const toVendorPeakAlertsDTO = (result) => ({
  vendorId: result.vendorId,
  shopName: result.shopName,
  alerts: result.alerts,
  totalAlerts: result.alerts.length,
  scannedAt: result.scannedAt,
});

// ─── Trend Analysis DTOs ─────────────────────────────────────────

/**
 * Shape trend analysis response.
 * @param {object} trend - Full trend result from analyticsService
 * @returns {object}
 */
const toTrendAnalysisDTO = (trend) => ({
  vendorId: trend.vendorId,
  timeSlotId: trend.timeSlotId,
  window: {
    days: trend.days,
    dataPoints: trend.dataPoints,
  },
  trend: {
    direction: trend.direction,
    slope: trend.slope,
    message: trend.message || _buildTrendMessage(trend),
  },
  dayOverDay: trend.dayOverDay || null,
  weekOverWeek: trend.weekOverWeek || null,
  series: trend.series || [],
  movingAverage: trend.movingAverage || [],
});

/**
 * Shape platform trend summary response.
 * @param {object} result
 * @returns {object}
 */
const toPlatformTrendDTO = (result) => ({
  window: {
    days: result.days,
    startDate: result.startDate,
    endDate: result.endDate,
  },
  vendors: result.vendors.map((v) => ({
    vendorId: v.vendorId,
    shopName: v.shopName,
    overallDirection: v.overallDirection,
    slots: v.slots.map((s) => ({
      timeSlotId: s.timeSlotId,
      slotLabel: s.slotLabel,
      direction: s.direction,
      slope: s.slope,
      totalOrders: s.totalOrders,
      dataPoints: s.dataPoints,
    })),
  })),
  summary: result.summary,
});

// ─── Helpers ─────────────────────────────────────────────────────

/**
 * Build human-readable trend message.
 * @param {object} trend
 * @returns {string}
 * @private
 */
const _buildTrendMessage = (trend) => {
  const absSlope = Math.abs(trend.slope);
  if (trend.direction === 'rising') {
    return `Demand is increasing by ~${absSlope} orders/day over the last ${trend.days} days.`;
  }
  if (trend.direction === 'falling') {
    return `Demand is decreasing by ~${absSlope} orders/day over the last ${trend.days} days.`;
  }
  return `Demand is stable over the last ${trend.days} days.`;
};

module.exports = {
  // Forecast
  toSlotForecastDTO,
  toVendorForecastDTO,
  toPlatformForecastDTO,
  // Heatmap
  toHeatmapDTO,
  toVendorHeatmapDTO,
  // Peak Detection
  toPeakDetectionDTO,
  toVendorPeakAlertsDTO,
  // Trend Analysis
  toTrendAnalysisDTO,
  toPlatformTrendDTO,
};
