/**
 * Menu item request validation schemas.
 */

const Joi = require('joi');

const addMenuItemSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required()
    .messages({ 'any.required': 'Item name is required' }),

  description: Joi.string().trim().max(300).allow('').optional(),

  price: Joi.number().positive().max(10000).required()
    .messages({ 'any.required': 'Price is required' }),

  category: Joi.string().trim().max(50).required()
    .messages({ 'any.required': 'Category is required' }),

  isVegetarian: Joi.boolean().optional(),

  isAvailable: Joi.boolean().optional(),

  preparationTime: Joi.number().integer().min(1).max(120).allow(null).optional(),

  imageUrl: Joi.string().trim().uri().allow(null, '').optional(),
});

const updateMenuItemSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  description: Joi.string().trim().max(300).allow('').optional(),
  price: Joi.number().positive().max(10000).optional(),
  category: Joi.string().trim().max(50).optional(),
  isVegetarian: Joi.boolean().optional(),
  isAvailable: Joi.boolean().optional(),
  preparationTime: Joi.number().integer().min(1).max(120).allow(null).optional(),
  imageUrl: Joi.string().trim().uri().allow(null, '').optional(),
}).min(1).messages({ 'object.min': 'At least one field must be provided for update' });

module.exports = {
  addMenuItemSchema,
  updateMenuItemSchema,
};
