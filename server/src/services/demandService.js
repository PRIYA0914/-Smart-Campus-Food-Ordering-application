/**
 * Demand service — deterministic demand aggregation logic.
 *
 * This service manages DemandSnapshot documents which store
 * pre-aggregated order counts per vendor per time slot per day.
 *
 * Architecture:
 * - Called by the order service after order placement or cancellation
 * - Reads are O(1) via the compound unique index
 * - Writes use atomic $inc operations (concurrent-safe)
 *
 * Why not real-time aggregation?
 * - Vendor dashboards auto-refresh. Real-time $group across orders
 *   is O(n) per request. Pre-aggregated snapshots make reads O(1).
 * - For 10 vendors × 6 slots/day × 365 days = 21,900 docs/year.
 *   Negligible storage cost for massive read performance gain.
 *
 * Demand insight computation (Step 5 will expand this):
 * - Peak capacity percentage
 * - Top ordered items per slot
 * - Historical trend analysis
 */

const demandRepository = require('../repositories/demandRepository');
const timeSlotRepository = require('../repositories/timeSlotRepository');
const vendorRepository = require('../repositories/vendorRepository');
const { NotFoundError } = require('../errors');

/**
 * Increment demand counters when a new order is placed.
 *
 * Uses upsert: creates the snapshot if it doesn't exist for this
 * vendor/slot/date, or increments the existing one.
 *
 * @param {object} params
 * @param {string} params.vendorId
 * @param {string} params.timeSlotId
 * @param {Date} params.orderDate
 * @param {number} params.itemCount - Total item quantity in the order
 * @param {number} params.orderTotal - Order total amount
 * @param {Array<{ menuItemId: string, name: string, quantity: number }>} params.items
 * @returns {Promise<void>}
 */
const incrementDemand = async ({
  vendorId,
  timeSlotId,
  orderDate,
  itemCount,
  orderTotal,
  items,
}) => {
  // Get the time slot to compute capacity percentage
  const timeSlot = await timeSlotRepository.findById(timeSlotId);

  const snapshot = await demandRepository.upsert(
    { vendorId, timeSlotId, date: orderDate },
    {
      $inc: {
        totalOrders: 1,
        totalItems: itemCount,
        totalRevenue: orderTotal,
      },
    }
  );

  // Update peak capacity percentage
  if (timeSlot && timeSlot.maxOrders) {
    const capacityPercent = Math.min(
      Math.round((snapshot.totalOrders / timeSlot.maxOrders) * 100),
      100
    );
    await demandRepository.upsert(
      { vendorId, timeSlotId, date: orderDate },
      { $set: { peakCapacityPercent: capacityPercent } }
    );
  }

  // Update top items (merge new items into existing top list)
  await _updateTopItems(vendorId, timeSlotId, orderDate, items);
};

/**
 * Decrement demand counters when an order is cancelled.
 *
 * @param {object} params
 * @param {string} params.vendorId
 * @param {string} params.timeSlotId
 * @param {Date} params.orderDate
 * @param {number} params.itemCount
 * @param {number} params.orderTotal
 * @returns {Promise<void>}
 */
const decrementDemand = async ({
  vendorId,
  timeSlotId,
  orderDate,
  itemCount,
  orderTotal,
}) => {
  const snapshot = await demandRepository.findOne(vendorId, timeSlotId, orderDate);
  if (!snapshot) {
    return; // No snapshot to decrement — edge case for legacy orders
  }

  await demandRepository.upsert(
    { vendorId, timeSlotId, date: orderDate },
    {
      $inc: {
        totalOrders: -1,
        totalItems: -itemCount,
        totalRevenue: -orderTotal,
      },
    }
  );

  // Recalculate capacity
  const timeSlot = await timeSlotRepository.findById(timeSlotId);
  if (timeSlot && timeSlot.maxOrders) {
    const updatedSnapshot = await demandRepository.findOne(vendorId, timeSlotId, orderDate);
    const capacityPercent = Math.max(
      Math.round((updatedSnapshot.totalOrders / timeSlot.maxOrders) * 100),
      0
    );
    await demandRepository.upsert(
      { vendorId, timeSlotId, date: orderDate },
      { $set: { peakCapacityPercent: capacityPercent } }
    );
  }
};

/**
 * Get demand insights for a vendor on a specific date.
 * @param {string} userId - Vendor's user ID
 * @param {string} [dateStr] - ISO date string (defaults to today)
 * @returns {Promise<Array>}
 */
const getVendorDemand = async (userId, dateStr) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }

  const date = dateStr
    ? new Date(dateStr)
    : _getTodayDate();

  return demandRepository.findByVendorAndDate(vendor._id.toString(), date);
};

/**
 * Get demand trend for a vendor over a date range.
 * @param {string} userId - Vendor's user ID
 * @param {string} startDateStr
 * @param {string} endDateStr
 * @returns {Promise<Array>}
 */
const getVendorDemandTrend = async (userId, startDateStr, endDateStr) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }

  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

  return demandRepository.findByVendorAndDateRange(
    vendor._id.toString(),
    startDate,
    endDate
  );
};

/**
 * Get platform-wide demand for a date (admin analytics).
 * @param {string} [dateStr] - ISO date string (defaults to today)
 * @returns {Promise<Array>}
 */
const getPlatformDemand = async (dateStr) => {
  const date = dateStr ? new Date(dateStr) : _getTodayDate();
  return demandRepository.findByDate(date);
};

/**
 * Update the top items list for a demand snapshot.
 * Merges new order items into the existing top items, keeping the
 * top 10 by count.
 *
 * @param {string} vendorId
 * @param {string} timeSlotId
 * @param {Date} orderDate
 * @param {Array<{ menuItemId: string, name: string, quantity: number }>} newItems
 * @returns {Promise<void>}
 * @private
 */
const _updateTopItems = async (vendorId, timeSlotId, orderDate, newItems) => {
  const snapshot = await demandRepository.findOne(vendorId, timeSlotId, orderDate);
  if (!snapshot) {
    return;
  }

  // Build a map of existing top items
  const itemMap = new Map();
  for (const existing of snapshot.topItems) {
    itemMap.set(existing.menuItemId.toString(), {
      menuItemId: existing.menuItemId,
      name: existing.name,
      count: existing.count,
    });
  }

  // Merge new items
  for (const item of newItems) {
    const key = item.menuItemId.toString();
    if (itemMap.has(key)) {
      itemMap.get(key).count += item.quantity;
    } else {
      itemMap.set(key, {
        menuItemId: item.menuItemId,
        name: item.name,
        count: item.quantity,
      });
    }
  }

  // Sort by count descending and keep top 10
  const sortedItems = Array.from(itemMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  await demandRepository.upsert(
    { vendorId, timeSlotId, date: orderDate },
    { $set: { topItems: sortedItems } }
  );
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

module.exports = {
  incrementDemand,
  decrementDemand,
  getVendorDemand,
  getVendorDemandTrend,
  getPlatformDemand,
};
