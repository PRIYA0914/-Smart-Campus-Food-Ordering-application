/**
 * Menu route definitions.
 *
 * Route design:
 *   - Public: browse vendor menu (nested under /vendors/:vendorId/menu)
 *   - Vendor: CRUD own menu items (under /menu)
 *
 * Note: The public menu browse route is mounted on the vendor router
 * at /vendors/:vendorId/menu. This router handles vendor-scoped operations.
 */

const { Router } = require('express');
const menuController = require('../controllers/menuController');
const { authenticate, authorize, validate } = require('../middleware');
const { ROLES } = require('../constants');
const {
  addMenuItemSchema,
  updateMenuItemSchema,
} = require('../validators/menuValidator');

const router = Router();

// --- Vendor routes (all require vendor role) ---
router.get(
  '/mine',
  authenticate,
  authorize(ROLES.VENDOR),
  menuController.getOwnMenu
);

router.post(
  '/',
  authenticate,
  authorize(ROLES.VENDOR),
  validate(addMenuItemSchema),
  menuController.addMenuItem
);

router.put(
  '/:itemId',
  authenticate,
  authorize(ROLES.VENDOR),
  validate(updateMenuItemSchema),
  menuController.updateMenuItem
);

router.delete(
  '/:itemId',
  authenticate,
  authorize(ROLES.VENDOR),
  menuController.deleteMenuItem
);

module.exports = router;
