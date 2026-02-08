/**
 * TimeSlot request validation schemas.
 */

const Joi = require('joi');

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const createTimeSlotSchema = Joi.object({
  label: Joi.string().trim().min(2).max(50).required()
    .messages({ 'any.required': 'Time slot label is required' }),

  startTime: Joi.string().pattern(TIME_PATTERN).required()
    .messages({
      'string.pattern.base': 'Start time must be in HH:MM format (24h)',
      'any.required': 'Start time is required',
    }),

  endTime: Joi.string().pattern(TIME_PATTERN).required()
    .messages({
      'string.pattern.base': 'End time must be in HH:MM format (24h)',
      'any.required': 'End time is required',
    }),

  maxOrders: Joi.number().integer().min(1).allow(null).optional(),

  isActive: Joi.boolean().optional(),
});

const updateTimeSlotSchema = Joi.object({
  label: Joi.string().trim().min(2).max(50).optional(),
  startTime: Joi.string().pattern(TIME_PATTERN).optional(),
  endTime: Joi.string().pattern(TIME_PATTERN).optional(),
  maxOrders: Joi.number().integer().min(1).allow(null).optional(),
  isActive: Joi.boolean().optional(),
}).min(1).messages({ 'object.min': 'At least one field must be provided for update' });

module.exports = {
  createTimeSlotSchema,
  updateTimeSlotSchema,
};
