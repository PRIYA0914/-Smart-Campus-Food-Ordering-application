/**
 * Order controller — thin HTTP boundary for order operations.
 *
 * Endpoints:
 *   POST   /api/v1/orders                  — Student places order
 *   GET    /api/v1/orders/mine              — Student's own orders
 *   GET    /api/v1/orders/vendor            — Vendor's incoming orders
 *   GET    /api/v1/orders/:id               — Get order detail
 *   PATCH  /api/v1/orders/:id/status        — Vendor updates order status
 *   PATCH  /api/v1/orders/:id/cancel        — Student cancels order
 */

const orderService = require('../services/orderService');
const { toOrderDTO, toOrderListDTO } = require('../dto/order.dto');
const { sendSuccess } = require('../utils/responseHelper');
const { HTTP_STATUS } = require('../constants');

/**
 * POST /api/v1/orders
 * Student places a new order.
 */
const placeOrder = async (req, res, next) => {
  try {
    const order = await orderService.placeOrder(req.user.userId, req.body);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Order placed successfully',
      data: toOrderDTO(order),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/orders/mine
 * Student: list own orders with pagination.
 */
const getStudentOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const { orders, total } = await orderService.getStudentOrders(
      req.user.userId,
      { page, limit }
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Orders retrieved',
      data: toOrderListDTO(orders, page, limit, total),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/orders/vendor
 * Vendor: list incoming orders with optional filters.
 */
const getVendorOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const filters = {};
    if (req.query.status) {
      filters.status = req.query.status;
    }
    if (req.query.timeSlotId) {
      filters.timeSlotId = req.query.timeSlotId;
    }
    if (req.query.date) {
      filters.date = req.query.date;
    }

    const { orders, total } = await orderService.getVendorOrders(
      req.user.userId,
      filters,
      { page, limit }
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Vendor orders retrieved',
      data: toOrderListDTO(orders, page, limit, total),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/orders/:id
 * Get a specific order (student or vendor or admin).
 */
const getOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(
      req.params.id,
      req.user.userId,
      req.user.role
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Order retrieved',
      data: toOrderDTO(order),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/orders/:id/status
 * Vendor updates order status (accept, prepare, ready, picked_up).
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await orderService.updateOrderStatus(
      req.params.id,
      status,
      req.user.userId
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: `Order status updated to ${status}`,
      data: toOrderDTO(order),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/orders/:id/cancel
 * Student cancels a placed order.
 */
const cancelOrder = async (req, res, next) => {
  try {
    const order = await orderService.cancelOrder(req.params.id, req.user.userId);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Order cancelled',
      data: toOrderDTO(order),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  placeOrder,
  getStudentOrders,
  getVendorOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
};
