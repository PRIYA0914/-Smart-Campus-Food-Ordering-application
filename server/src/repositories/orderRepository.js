/**
 * Order repository — data access layer for Order model.
 */

const Order = require('../models/Order');

/**
 * Find an order by ID.
 * @param {string} orderId
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findById = async (orderId) => {
  return Order.findById(orderId);
};

/**
 * Find an order by ID with populated references.
 * @param {string} orderId
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findByIdPopulated = async (orderId) => {
  return Order.findById(orderId)
    .populate('vendorId', 'shopName')
    .populate('timeSlotId', 'label startTime endTime');
};

/**
 * Find orders by student ID (paginated, newest first).
 * @param {string} studentId
 * @param {{ page: number, limit: number }} pagination
 * @returns {Promise<{ orders: Array, total: number }>}
 */
const findByStudentId = async (studentId, { page = 1, limit = 10 } = {}) => {
  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find({ studentId })
      .populate('vendorId', 'shopName')
      .populate('timeSlotId', 'label startTime endTime')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments({ studentId }),
  ]);
  return { orders, total };
};

/**
 * Find orders for a vendor, optionally filtered by status and time slot.
 * @param {string} vendorId
 * @param {object} [filters={}]
 * @param {string} [filters.status]
 * @param {string} [filters.timeSlotId]
 * @param {string} [filters.orderDate] - ISO date string
 * @param {{ page: number, limit: number }} [pagination]
 * @returns {Promise<{ orders: Array, total: number }>}
 */
const findByVendorId = async (vendorId, filters = {}, { page = 1, limit = 20 } = {}) => {
  const query = { vendorId };

  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.timeSlotId) {
    query.timeSlotId = filters.timeSlotId;
  }
  if (filters.orderDate) {
    const date = new Date(filters.orderDate);
    const nextDay = new Date(date);
    nextDay.setDate(nextDay.getDate() + 1);
    query.orderDate = { $gte: date, $lt: nextDay };
  }

  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find(query)
      .populate('studentId', 'name email')
      .populate('timeSlotId', 'label startTime endTime')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(query),
  ]);
  return { orders, total };
};

/**
 * Create a new order.
 * @param {object} orderData
 * @returns {Promise<import('mongoose').Document>}
 */
const create = async (orderData) => {
  const order = new Order(orderData);
  return order.save();
};

/**
 * Update an order's status and push to status history.
 * @param {string} orderId
 * @param {string} newStatus
 * @returns {Promise<import('mongoose').Document|null>}
 */
const updateStatus = async (orderId, newStatus) => {
  return Order.findByIdAndUpdate(
    orderId,
    {
      status: newStatus,
      $push: {
        statusHistory: { status: newStatus, timestamp: new Date() },
      },
    },
    { new: true, runValidators: true }
  );
};

/**
 * Count orders for a vendor in a specific time slot on a given date.
 * Used for capacity checking.
 * @param {string} vendorId
 * @param {string} timeSlotId
 * @param {Date} orderDate
 * @returns {Promise<number>}
 */
const countByVendorSlotDate = async (vendorId, timeSlotId, orderDate) => {
  const nextDay = new Date(orderDate);
  nextDay.setDate(nextDay.getDate() + 1);

  return Order.countDocuments({
    vendorId,
    timeSlotId,
    orderDate: { $gte: orderDate, $lt: nextDay },
    status: { $nin: ['cancelled'] },
  });
};

/**
 * Aggregate order count per time slot for a vendor on a given date.
 * Used by demand service.
 * @param {string} vendorId
 * @param {Date} date
 * @returns {Promise<Array<{ _id: string, count: number, totalItems: number, totalRevenue: number }>>}
 */
const aggregateByVendorAndDate = async (vendorId, date) => {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);

  return Order.aggregate([
    {
      $match: {
        vendorId: require('mongoose').Types.ObjectId.createFromHexString(vendorId),
        orderDate: { $gte: date, $lt: nextDay },
        status: { $nin: ['cancelled'] },
      },
    },
    {
      $group: {
        _id: '$timeSlotId',
        count: { $sum: 1 },
        totalItems: { $sum: { $size: '$items' } },
        totalRevenue: { $sum: '$totalAmount' },
      },
    },
  ]);
};

module.exports = {
  findById,
  findByIdPopulated,
  findByStudentId,
  findByVendorId,
  create,
  updateStatus,
  countByVendorSlotDate,
  aggregateByVendorAndDate,
};
