/**
 * Vendor request validation schemas.
 */

const Joi = require('joi');

const createVendorSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required()
    .messages({ 'any.required': 'Owner name is required' }),

  email: Joi.string().trim().lowercase().email().required()
    .messages({ 'any.required': 'Owner email is required' }),

  password: Joi.string().min(8).max(128)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .required()
    .messages({
      'string.pattern.base': 'Password must contain at least one uppercase, one lowercase, and one number',
      'any.required': 'Password is required',
    }),

  shopName: Joi.string().trim().min(2).max(100).required()
    .messages({ 'any.required': 'Shop name is required' }),

  description: Joi.string().trim().max(500).allow('').optional(),

  cuisineType: Joi.array().items(Joi.string().trim().max(30)).max(5).optional(),

  operatingHours: Joi.object({
    open: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required()
      .messages({ 'string.pattern.base': 'Use HH:MM format (24h)' }),
    close: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required()
      .messages({ 'string.pattern.base': 'Use HH:MM format (24h)' }),
  }).required()
    .messages({ 'any.required': 'Operating hours are required' }),

  preparationTime: Joi.number().integer().min(1).max(120).required()
    .messages({ 'any.required': 'Average preparation time is required' }),
});

const updateVendorSchema = Joi.object({
  shopName: Joi.string().trim().min(2).max(100).optional(),
  description: Joi.string().trim().max(500).allow('').optional(),
  cuisineType: Joi.array().items(Joi.string().trim().max(30)).max(5).optional(),
  operatingHours: Joi.object({
    open: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required(),
    close: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required(),
  }).optional(),
  preparationTime: Joi.number().integer().min(1).max(120).optional(),
  isActive: Joi.boolean().optional(),
}).min(1).messages({ 'object.min': 'At least one field must be provided for update' });

module.exports = {
  createVendorSchema,
  updateVendorSchema,
};
