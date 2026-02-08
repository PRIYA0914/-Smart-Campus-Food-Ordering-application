/**
 * Vendor route definitions.
 *
 * Route design:
 *   - Public: list active vendors, get vendor by ID
 *   - Vendor: get own profile, update own profile
 *   - Admin: create vendor, list all vendors, toggle status
 */

const { Router } = require('express');
const vendorController = require('../controllers/vendorController');
const { authenticate, authorize, validate } = require('../middleware');
const { ROLES } = require('../constants');
const {
  createVendorSchema,
  updateVendorSchema,
} = require('../validators/vendorValidator');

const router = Router();

// ─── IMPORTANT: Literal paths BEFORE parameterized /:id ─────────
// Express matches top-to-bottom. /me/profile and /all/list must
// be registered before /:id or they'll be captured as id params.

// --- Vendor: own profile ---
router.get(
  '/me/profile',
  authenticate,
  authorize(ROLES.VENDOR),
  vendorController.getOwnProfile
);

// --- Admin: list all vendors ---
router.get(
  '/all/list',
  authenticate,
  authorize(ROLES.ADMIN),
  vendorController.listAllVendors
);

// --- Admin: create vendor ---
router.post(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  validate(createVendorSchema),
  vendorController.createVendor
);

// --- Public routes ---
router.get('/', vendorController.listActiveVendors);
router.get('/:id', vendorController.getVendorById);

// --- Vendor: update own profile ---
router.put(
  '/:id',
  authenticate,
  authorize(ROLES.VENDOR),
  validate(updateVendorSchema),
  vendorController.updateVendorProfile
);

// --- Admin: toggle vendor status ---
router.patch(
  '/:id/status',
  authenticate,
  authorize(ROLES.ADMIN),
  vendorController.setVendorStatus
);

module.exports = router;
