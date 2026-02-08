/**
 * Order service — core business logic for order lifecycle.
 *
 * This is the most complex service because order placement involves:
 * 1. Validating the vendor exists and is active
 * 2. Validating the time slot exists and is active
 * 3. Validating all menu items exist, are available, and belong to the vendor
 * 4. Checking time slot capacity
 * 5. Computing the total from item prices × quantities (server-side, never trust client)
 * 6. Creating the order with embedded item snapshots
 * 7. Updating demand snapshots (cross-service call)
 *
 * Business rules:
 * - Students can only view/cancel their own orders
 * - Vendors can only manage orders for their own shop
 * - Status transitions follow the state machine in constants/orderStatus.js
 * - Cancelled orders decrement demand counts
 * - Total is always server-computed (client-sent total is ignored)
 */

const orderRepository = require('../repositories/orderRepository');
const vendorRepository = require('../repositories/vendorRepository');
const menuRepository = require('../repositories/menuRepository');
const timeSlotRepository = require('../repositories/timeSlotRepository');
const { ORDER_STATUS, ORDER_TRANSITIONS, HTTP_STATUS } = require('../constants');
const {
  NotFoundError,
  AuthorizationError,
  AppError,
} = require('../errors');

/**
 * Place a new order.
 *
 * This is the critical path — every validation is explicit, and the
 * total is server-computed from actual menu item prices.
 *
 * @param {string} studentId - Authenticated student's user ID
 * @param {object} orderData
 * @param {string} orderData.vendorId
 * @param {string} orderData.timeSlotId
 * @param {Array<{ menuItemId: string, quantity: number }>} orderData.items
 * @param {string} [orderData.specialInstructions]
 * @returns {Promise<import('mongoose').Document>}
 */
const placeOrder = async (studentId, orderData) => {
  const { vendorId, timeSlotId, items, specialInstructions } = orderData;

  // 1. Validate vendor exists and is active
  const vendor = await vendorRepository.findById(vendorId);
  if (!vendor) {
    throw new NotFoundError('Vendor');
  }
  if (!vendor.isActive) {
    throw new AppError('This vendor is currently not accepting orders', HTTP_STATUS.BAD_REQUEST);
  }

  // 2. Validate time slot exists and is active
  const timeSlot = await timeSlotRepository.findById(timeSlotId);
  if (!timeSlot) {
    throw new NotFoundError('Time slot');
  }
  if (!timeSlot.isActive) {
    throw new AppError('This time slot is no longer available', HTTP_STATUS.BAD_REQUEST);
  }

  // 3. Validate menu items
  const menuItemIds = items.map((item) => item.menuItemId);
  const menuItems = await menuRepository.findByIds(menuItemIds);

  // Build a lookup map for O(1) access
  const menuItemMap = new Map();
  for (const mi of menuItems) {
    menuItemMap.set(mi._id.toString(), mi);
  }

  // Validate each requested item
  const orderItems = [];
  let totalAmount = 0;

  for (const requestedItem of items) {
    const menuItem = menuItemMap.get(requestedItem.menuItemId);

    if (!menuItem) {
      throw new NotFoundError(`Menu item (${requestedItem.menuItemId})`);
    }

    if (!menuItem.isAvailable) {
      throw new AppError(
        `"${menuItem.name}" is currently unavailable`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    if (menuItem.vendorId.toString() !== vendorId) {
      throw new AppError(
        `"${menuItem.name}" does not belong to this vendor`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Build the embedded order item snapshot
    const lineTotal = menuItem.price * requestedItem.quantity;
    totalAmount += lineTotal;

    orderItems.push({
      menuItemId: menuItem._id,
      name: menuItem.name,
      price: menuItem.price,
      quantity: requestedItem.quantity,
    });
  }

  // Round to 2 decimal places (floating point safety)
  totalAmount = Math.round(totalAmount * 100) / 100;

  // 4. Check time slot capacity
  const orderDate = _getOrderDate();
  if (timeSlot.maxOrders !== null) {
    const currentCount = await orderRepository.countByVendorSlotDate(
      vendorId,
      timeSlotId,
      orderDate
    );
    if (currentCount >= timeSlot.maxOrders) {
      throw new AppError(
        `Time slot "${timeSlot.label}" is fully booked`,
        HTTP_STATUS.CONFLICT
      );
    }
  }

  // 5. Create the order
  const order = await orderRepository.create({
    studentId,
    vendorId,
    timeSlotId,
    items: orderItems,
    totalAmount,
    orderDate,
    specialInstructions: specialInstructions || '',
    status: ORDER_STATUS.PLACED,
  });

  return order;
};

/**
 * Get paginated order history for a student.
 * @param {string} studentId
 * @param {{ page: number, limit: number }} pagination
 * @returns {Promise<{ orders: Array, total: number }>}
 */
const getStudentOrders = async (studentId, pagination) => {
  return orderRepository.findByStudentId(studentId, pagination);
};

/**
 * Get a single order by ID.
 * Enforces ownership: students see their own, vendors see their shop's.
 *
 * @param {string} orderId
 * @param {string} requestingUserId
 * @param {string} requestingRole
 * @returns {Promise<import('mongoose').Document>}
 */
const getOrderById = async (orderId, requestingUserId, requestingRole) => {
  const order = await orderRepository.findByIdPopulated(orderId);
  if (!order) {
    throw new NotFoundError('Order');
  }

  if (requestingRole === 'student') {
    if (order.studentId.toString() !== requestingUserId) {
      throw new AuthorizationError('You can only view your own orders');
    }
  } else if (requestingRole === 'vendor') {
    // Need to check if the vendor owns this order's vendor
    const vendor = await vendorRepository.findByUserId(requestingUserId);
    if (!vendor || order.vendorId._id.toString() !== vendor._id.toString()) {
      throw new AuthorizationError('You can only view your own shop orders');
    }
  }
  // Admin can view any order

  return order;
};

/**
 * Get orders for a vendor's shop (vendor dashboard).
 * @param {string} userId - Vendor's user ID
 * @param {object} filters - { status, timeSlotId, orderDate }
 * @param {{ page: number, limit: number }} pagination
 * @returns {Promise<{ orders: Array, total: number }>}
 */
const getVendorOrders = async (userId, filters, pagination) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }

  return orderRepository.findByVendorId(vendor._id.toString(), filters, pagination);
};

/**
 * Update order status (vendor operation).
 *
 * Enforces:
 * - Vendor ownership
 * - Valid state transitions (state machine)
 *
 * @param {string} orderId
 * @param {string} newStatus
 * @param {string} vendorUserId - Authenticated vendor's user ID
 * @returns {Promise<import('mongoose').Document>}
 */
const updateOrderStatus = async (orderId, newStatus, vendorUserId) => {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new NotFoundError('Order');
  }

  // Ownership check
  const vendor = await vendorRepository.findByUserId(vendorUserId);
  if (!vendor || order.vendorId.toString() !== vendor._id.toString()) {
    throw new AuthorizationError('You can only update orders for your own shop');
  }

  // State machine validation
  const allowedTransitions = ORDER_TRANSITIONS[order.status];
  if (!allowedTransitions || !allowedTransitions.includes(newStatus)) {
    throw new AppError(
      `Cannot transition order from "${order.status}" to "${newStatus}". ` +
        `Allowed transitions: ${allowedTransitions ? allowedTransitions.join(', ') : 'none'}`,
      HTTP_STATUS.BAD_REQUEST
    );
  }

  return orderRepository.updateStatus(orderId, newStatus);
};

/**
 * Cancel an order (student operation).
 *
 * Students can only cancel orders in PLACED status.
 *
 * @param {string} orderId
 * @param {string} studentId
 * @returns {Promise<import('mongoose').Document>}
 */
const cancelOrder = async (orderId, studentId) => {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new NotFoundError('Order');
  }

  if (order.studentId.toString() !== studentId) {
    throw new AuthorizationError('You can only cancel your own orders');
  }

  if (order.status !== ORDER_STATUS.PLACED) {
    throw new AppError(
      `Cannot cancel an order with status "${order.status}". Only "placed" orders can be cancelled.`,
      HTTP_STATUS.BAD_REQUEST
    );
  }

  return orderRepository.updateStatus(orderId, ORDER_STATUS.CANCELLED);
};

/**
 * Get the order date (today at midnight UTC).
 * Separated for testability.
 * @returns {Date}
 * @private
 */
const _getOrderDate = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};

module.exports = {
  placeOrder,
  getStudentOrders,
  getOrderById,
  getVendorOrders,
  updateOrderStatus,
  cancelOrder,
};
