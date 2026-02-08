/**
 * Auth request validation schemas.
 *
 * Rationale: Joi schemas validate request shape BEFORE the controller
 * executes. This is the first line of defense — rejects malformed
 * requests with clear field-level errors. Mongoose schema validation
 * is the second line (data integrity at persist time).
 *
 * Why Joi over express-validator:
 * - Declarative schema definition (easier to review in PRs)
 * - Composable and reusable
 * - Rich error formatting out of the box
 */

const Joi = require('joi');

const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;
const NAME_MIN = 2;
const NAME_MAX = 100;

const registerSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(NAME_MIN)
    .max(NAME_MAX)
    .required()
    .messages({
      'string.min': `Name must be at least ${NAME_MIN} characters`,
      'string.max': `Name must not exceed ${NAME_MAX} characters`,
      'any.required': 'Name is required',
    }),

  email: Joi.string()
    .trim()
    .lowercase()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required',
    }),

  password: Joi.string()
    .min(PASSWORD_MIN)
    .max(PASSWORD_MAX)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .required()
    .messages({
      'string.min': `Password must be at least ${PASSWORD_MIN} characters`,
      'string.max': `Password must not exceed ${PASSWORD_MAX} characters`,
      'string.pattern.base':
        'Password must contain at least one uppercase letter, one lowercase letter, and one number',
      'any.required': 'Password is required',
    }),
});

const loginSchema = Joi.object({
  email: Joi.string()
    .trim()
    .lowercase()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required',
    }),

  password: Joi.string()
    .required()
    .messages({
      'any.required': 'Password is required',
    }),
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string()
    .required()
    .messages({
      'any.required': 'Refresh token is required',
    }),
});

const logoutSchema = Joi.object({
  refreshToken: Joi.string()
    .required()
    .messages({
      'any.required': 'Refresh token is required',
    }),
});

module.exports = {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
};
