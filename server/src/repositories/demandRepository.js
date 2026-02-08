/**
 * Demand repository — data access layer for DemandSnapshot model.
 *
 * Extended in Step 5 with aggregation queries for:
 * - Same-weekday historical lookup (forecasting)
 * - Cross-vendor heatmap snapshots
 * - Multi-day capacity series (peak detection & trend analysis)
 */

const DemandSnapshot = require('../models/DemandSnapshot');

/**
 * Upsert a demand snapshot (create if not exists, update if exists).
 * Uses the compound unique index { vendorId, timeSlotId, date }.
 * @param {object} filter - { vendorId, timeSlotId, date }
 * @param {object} update - Fields to increment or set
 * @returns {Promise<import('mongoose').Document>}
 */
const upsert = async (filter, update) => {
  return DemandSnapshot.findOneAndUpdate(
    filter,
    update,
    { new: true, upsert: true, runValidators: true }
  );
};

/**
 * Get demand snapshots for a vendor on a specific date.
 * @param {string} vendorId
 * @param {Date} date
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findByVendorAndDate = async (vendorId, date) => {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);

  return DemandSnapshot.find({
    vendorId,
    date: { $gte: date, $lt: nextDay },
  })
    .populate('timeSlotId', 'label startTime endTime maxOrders')
    .sort({ 'timeSlotId.startTime': 1 });
};

/**
 * Get demand trend for a vendor over a date range.
 * @param {string} vendorId
 * @param {Date} startDate
 * @param {Date} endDate
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findByVendorAndDateRange = async (vendorId, startDate, endDate) => {
  return DemandSnapshot.find({
    vendorId,
    date: { $gte: startDate, $lte: endDate },
  })
    .populate('timeSlotId', 'label startTime endTime maxOrders')
    .sort({ date: 1 });
};

/**
 * Get demand across all vendors for a date (admin analytics).
 * @param {Date} date
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findByDate = async (date) => {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);

  return DemandSnapshot.find({
    date: { $gte: date, $lt: nextDay },
  })
    .populate('vendorId', 'shopName')
    .populate('timeSlotId', 'label startTime endTime maxOrders');
};

/**
 * Get a specific snapshot.
 * @param {string} vendorId
 * @param {string} timeSlotId
 * @param {Date} date
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findOne = async (vendorId, timeSlotId, date) => {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);

  return DemandSnapshot.findOne({
    vendorId,
    timeSlotId,
    date: { $gte: date, $lt: nextDay },
  });
};

// ─── Step 5: Forecasting & Analytics Queries ────────────────────

/**
 * Get snapshots for a vendor + slot on specific dates (for same-weekday lookup).
 *
 * Used by the forecast engine to collect "all Mondays in the last 4 weeks"
 * for a given vendor/slot. Accepts an array of target dates.
 *
 * @param {string} vendorId
 * @param {string} timeSlotId
 * @param {Array<Date>} dates - Array of midnight-UTC dates to match
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findByVendorSlotAndDates = async (vendorId, timeSlotId, dates) => {
  if (!dates.length) {
    return [];
  }

  // Build $or of date ranges (each date is a 24-hour window)
  const dateFilters = dates.map((d) => {
    const nextDay = new Date(d);
    nextDay.setDate(nextDay.getDate() + 1);
    return { date: { $gte: d, $lt: nextDay } };
  });

  return DemandSnapshot.find({
    vendorId,
    timeSlotId,
    $or: dateFilters,
  }).sort({ date: 1 });
};

/**
 * Get all snapshots for a vendor + slot within a date range.
 * Returns raw snapshots (no populate) for fast forecasting computation.
 *
 * @param {string} vendorId
 * @param {string} timeSlotId
 * @param {Date} startDate
 * @param {Date} endDate
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findByVendorSlotAndDateRange = async (vendorId, timeSlotId, startDate, endDate) => {
  const nextEndDay = new Date(endDate);
  nextEndDay.setDate(nextEndDay.getDate() + 1);

  return DemandSnapshot.find({
    vendorId,
    timeSlotId,
    date: { $gte: startDate, $lt: nextEndDay },
  }).sort({ date: 1 });
};

/**
 * Get all snapshots for a specific date across all vendors and slots.
 * Populated for heatmap rendering.
 *
 * @param {Date} date
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findAllForDate = async (date) => {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);

  return DemandSnapshot.find({
    date: { $gte: date, $lt: nextDay },
  })
    .populate('vendorId', 'shopName isActive')
    .populate('timeSlotId', 'label startTime endTime maxOrders isActive');
};

/**
 * Aggregate total demand per time slot for a date across all vendors.
 * Used for platform-level capacity heatmap.
 *
 * @param {Date} date
 * @returns {Promise<Array<{ _id: string, totalOrders: number, totalItems: number, totalRevenue: number }>>}
 */
const aggregateBySlotForDate = async (date) => {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);

  return DemandSnapshot.aggregate([
    { $match: { date: { $gte: date, $lt: nextDay } } },
    {
      $group: {
        _id: '$timeSlotId',
        totalOrders: { $sum: '$totalOrders' },
        totalItems: { $sum: '$totalItems' },
        totalRevenue: { $sum: '$totalRevenue' },
        vendorCount: { $sum: 1 },
      },
    },
  ]);
};

/**
 * Get multi-day capacity series for a vendor + slot.
 * Returns { date, totalOrders, peakCapacityPercent } for each day.
 * Used by peak detection and trend analysis.
 *
 * @param {string} vendorId
 * @param {string} timeSlotId
 * @param {number} days - Number of past days to include
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findCapacitySeries = async (vendorId, timeSlotId, days) => {
  const endDate = new Date();
  endDate.setUTCHours(23, 59, 59, 999);

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setUTCHours(0, 0, 0, 0);

  return DemandSnapshot.find({
    vendorId,
    timeSlotId,
    date: { $gte: startDate, $lte: endDate },
  })
    .select('date totalOrders peakCapacityPercent')
    .sort({ date: 1 });
};

module.exports = {
  upsert,
  findByVendorAndDate,
  findByVendorAndDateRange,
  findByDate,
  findOne,
  // Step 5 additions
  findByVendorSlotAndDates,
  findByVendorSlotAndDateRange,
  findAllForDate,
  aggregateBySlotForDate,
  findCapacitySeries,
};
