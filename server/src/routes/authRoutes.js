/**
 * Auth route definitions.
 *
 * Principle: Routes are PURE MAPPING. They connect:
 *   HTTP method + path → middleware chain → controller function
 *
 * No logic, no conditionals, no data transformation.
 * This makes the API surface readable at a glance.
 */

const { Router } = require('express');
const authController = require('../controllers/authController');
const { authenticate, validate, authLimiter } = require('../middleware');
const {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
} = require('../validators/authValidator');

const router = Router();

// --- Public routes (no auth required) ---
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/refresh', validate(refreshSchema), authController.refresh);

// --- Protected routes (auth required) ---
router.post('/logout', authenticate, validate(logoutSchema), authController.logout);
router.get('/me', authenticate, authController.getMe);

module.exports = router;
