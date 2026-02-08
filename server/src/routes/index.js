/**
 * Route aggregator — single mount point for all route groups.
 *
 * Rationale: app.js mounts this file once at /api/v1. Each domain
 * gets its own router file. Adding a new domain is a single-line
 * change here + a new route file. No modification to app.js needed.
 */

const { Router } = require('express');
const authRoutes = require('./authRoutes');
const vendorRoutes = require('./vendorRoutes');
const menuRoutes = require('./menuRoutes');
const menuController = require('../controllers/menuController');
const timeSlotRoutes = require('./timeSlotRoutes');
const orderRoutes = require('./orderRoutes');
const demandRoutes = require('./demandRoutes');

const router = Router();

router.use('/auth', authRoutes);
router.use('/vendors', vendorRoutes);
router.use('/menu', menuRoutes);
router.use('/timeslots', timeSlotRoutes);
router.use('/orders', orderRoutes);
router.use('/demand', demandRoutes);

// Public menu browse route: GET /api/v1/vendors/:vendorId/menu
// Mounted here to avoid circular dependency between vendor and menu routers.
router.get('/vendors/:vendorId/menu', menuController.getVendorMenu);

module.exports = router;
