/**
 * Order request validation schemas.
 */

const Joi = require('joi');

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const placeOrderSchema = Joi.object({
  vendorId: Joi.string().pattern(OBJECT_ID_PATTERN).required()
    .messages({
      'string.pattern.base': 'Invalid vendor ID format',
      'any.required': 'Vendor ID is required',
    }),

  timeSlotId: Joi.string().pattern(OBJECT_ID_PATTERN).required()
    .messages({
      'string.pattern.base': 'Invalid time slot ID format',
      'any.required': 'Time slot ID is required',
    }),

  items: Joi.array()
    .items(
      Joi.object({
        menuItemId: Joi.string().pattern(OBJECT_ID_PATTERN).required()
          .messages({ 'string.pattern.base': 'Invalid menu item ID format' }),
        quantity: Joi.number().integer().min(1).max(20).required()
          .messages({ 'number.max': 'Maximum 20 of any single item per order' }),
      })
    )
    .min(1)
    .max(20)
    .required()
    .messages({
      'array.min': 'Order must contain at least 1 item',
      'array.max': 'Order cannot contain more than 20 items',
      'any.required': 'Order items are required',
    }),

  specialInstructions: Joi.string().trim().max(300).allow('').optional(),
});

const updateOrderStatusSchema = Joi.object({
  status: Joi.string()
    .valid('accepted', 'preparing', 'ready', 'picked_up', 'cancelled')
    .required()
    .messages({
      'any.only': 'Invalid order status',
      'any.required': 'New status is required',
    }),
});

module.exports = {
  placeOrderSchema,
  updateOrderStatusSchema,
};
