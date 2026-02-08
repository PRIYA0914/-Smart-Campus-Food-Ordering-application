/**
 * Time slot route definitions.
 *
 * Route design:
 *   - Public: list active time slots
 *   - Admin: full CRUD (create, read all, update, delete)
 */

const { Router } = require('express');
const timeSlotController = require('../controllers/timeSlotController');
const { authenticate, authorize, validate } = require('../middleware');
const { ROLES } = require('../constants');
const {
  createTimeSlotSchema,
  updateTimeSlotSchema,
} = require('../validators/timeSlotValidator');

const router = Router();

// ─── Literal paths BEFORE parameterized /:id ────────────────────

// --- Admin: list all slots (including inactive) ---
router.get(
  '/all/list',
  authenticate,
  authorize(ROLES.ADMIN),
  timeSlotController.listAllSlots
);

// --- Admin: create slot ---
router.post(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  validate(createTimeSlotSchema),
  timeSlotController.createSlot
);

// --- Public routes ---
router.get('/', timeSlotController.listActiveSlots);
router.get('/:id', timeSlotController.getSlotById);

// --- Admin: update slot ---
router.put(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  validate(updateTimeSlotSchema),
  timeSlotController.updateSlot
);

// --- Admin: delete (deactivate) slot ---
router.delete(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  timeSlotController.deleteSlot
);

module.exports = router;
