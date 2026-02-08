/**
 * Order route definitions.
 *
 * Route design:
 *   - Student: place order, view own orders, cancel order
 *   - Vendor: view incoming orders, update order status
 *   - Any authenticated role: get order by ID (service enforces ownership)
 */

const { Router } = require('express');
const orderController = require('../controllers/orderController');
const { authenticate, authorize, validate } = require('../middleware');
const { ROLES } = require('../constants');
const {
  placeOrderSchema,
  updateOrderStatusSchema,
} = require('../validators/orderValidator');

const router = Router();

// All order routes require authentication
router.use(authenticate);

// --- Student routes ---
router.post(
  '/',
  authorize(ROLES.STUDENT),
  validate(placeOrderSchema),
  orderController.placeOrder
);

router.get(
  '/mine',
  authorize(ROLES.STUDENT),
  orderController.getStudentOrders
);

router.patch(
  '/:id/cancel',
  authorize(ROLES.STUDENT),
  orderController.cancelOrder
);

// --- Vendor routes ---
router.get(
  '/vendor',
  authorize(ROLES.VENDOR),
  orderController.getVendorOrders
);

router.patch(
  '/:id/status',
  authorize(ROLES.VENDOR),
  validate(updateOrderStatusSchema),
  orderController.updateOrderStatus
);

// --- Shared routes (service-level ownership check) ---
router.get(
  '/:id',
  authorize(ROLES.STUDENT, ROLES.VENDOR, ROLES.ADMIN),
  orderController.getOrderById
);

module.exports = router;
