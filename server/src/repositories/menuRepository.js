/**
 * Menu repository — data access layer for MenuItem model.
 */

const MenuItem = require('../models/MenuItem');

/**
 * Find a menu item by ID.
 * @param {string} itemId
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findById = async (itemId) => {
  return MenuItem.findById(itemId);
};

/**
 * Find all available menu items for a vendor.
 * @param {string} vendorId
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findAvailableByVendorId = async (vendorId) => {
  return MenuItem.find({ vendorId, isAvailable: true }).sort({ category: 1, name: 1 });
};

/**
 * Find all menu items for a vendor (including unavailable — vendor's own view).
 * @param {string} vendorId
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findAllByVendorId = async (vendorId) => {
  return MenuItem.find({ vendorId }).sort({ category: 1, name: 1 });
};

/**
 * Find multiple menu items by their IDs (for order validation).
 * @param {string[]} itemIds
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findByIds = async (itemIds) => {
  return MenuItem.find({ _id: { $in: itemIds } });
};

/**
 * Create a new menu item.
 * @param {object} itemData
 * @returns {Promise<import('mongoose').Document>}
 */
const create = async (itemData) => {
  const item = new MenuItem(itemData);
  return item.save();
};

/**
 * Update a menu item by ID.
 * @param {string} itemId
 * @param {object} updateData
 * @returns {Promise<import('mongoose').Document|null>}
 */
const updateById = async (itemId, updateData) => {
  return MenuItem.findByIdAndUpdate(itemId, updateData, {
    new: true,
    runValidators: true,
  });
};

/**
 * Delete a menu item by ID.
 * @param {string} itemId
 * @returns {Promise<import('mongoose').Document|null>}
 */
const deleteById = async (itemId) => {
  return MenuItem.findByIdAndDelete(itemId);
};

/**
 * Count items for a vendor.
 * @param {string} vendorId
 * @returns {Promise<number>}
 */
const countByVendorId = async (vendorId) => {
  return MenuItem.countDocuments({ vendorId });
};

module.exports = {
  findById,
  findAvailableByVendorId,
  findAllByVendorId,
  findByIds,
  create,
  updateById,
  deleteById,
  countByVendorId,
};
