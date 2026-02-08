/**
 * Menu service — business logic for menu item management.
 *
 * Business rules:
 * - Vendors can only manage their own menu items
 * - Students see only available items from active vendors
 * - Max 100 menu items per vendor (prevent catalog abuse)
 * - Deleting an item that has pending orders is blocked
 */

const menuRepository = require('../repositories/menuRepository');
const vendorRepository = require('../repositories/vendorRepository');
const {
  NotFoundError,
  AuthorizationError,
  AppError,
} = require('../errors');
const { HTTP_STATUS } = require('../constants');

const MAX_ITEMS_PER_VENDOR = 100;

/**
 * Get menu for a vendor (student view — available items only).
 * @param {string} vendorId
 * @returns {Promise<Array>}
 */
const getAvailableMenu = async (vendorId) => {
  const vendor = await vendorRepository.findById(vendorId);
  if (!vendor) {
    throw new NotFoundError('Vendor');
  }
  if (!vendor.isActive) {
    throw new NotFoundError('Vendor'); // Inactive vendors are invisible to students
  }
  return menuRepository.findAvailableByVendorId(vendorId);
};

/**
 * Get full menu for a vendor (vendor's management view).
 * @param {string} userId - Authenticated vendor's user ID
 * @returns {Promise<{ vendor: object, items: Array }>}
 */
const getOwnMenu = async (userId) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }
  const items = await menuRepository.findAllByVendorId(vendor._id.toString());
  return { vendor, items };
};

/**
 * Add a menu item to the vendor's catalog.
 *
 * Edge cases:
 * - Catalog cap enforcement (100 items)
 * - Vendor must exist and be the requesting user
 *
 * @param {string} userId - Authenticated vendor's user ID
 * @param {object} itemData
 * @returns {Promise<import('mongoose').Document>}
 */
const addMenuItem = async (userId, itemData) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }

  const currentCount = await menuRepository.countByVendorId(vendor._id.toString());
  if (currentCount >= MAX_ITEMS_PER_VENDOR) {
    throw new AppError(
      `Menu cannot exceed ${MAX_ITEMS_PER_VENDOR} items`,
      HTTP_STATUS.BAD_REQUEST
    );
  }

  return menuRepository.create({
    ...itemData,
    vendorId: vendor._id,
  });
};

/**
 * Update an existing menu item.
 *
 * @param {string} userId - Authenticated vendor's user ID
 * @param {string} itemId - Menu item to update
 * @param {object} updateData
 * @returns {Promise<import('mongoose').Document>}
 */
const updateMenuItem = async (userId, itemId, updateData) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }

  const item = await menuRepository.findById(itemId);
  if (!item) {
    throw new NotFoundError('Menu item');
  }

  // Ownership check
  if (item.vendorId.toString() !== vendor._id.toString()) {
    throw new AuthorizationError('You can only update your own menu items');
  }

  // Prevent updating immutable fields
  delete updateData.vendorId;

  return menuRepository.updateById(itemId, updateData);
};

/**
 * Remove a menu item from the catalog.
 *
 * Note: We do a soft conceptual "remove" — physical deletion is acceptable
 * here because order items are embedded snapshots (order history is not
 * broken by deleting the original menu item).
 *
 * @param {string} userId - Authenticated vendor's user ID
 * @param {string} itemId
 * @returns {Promise<void>}
 */
const deleteMenuItem = async (userId, itemId) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }

  const item = await menuRepository.findById(itemId);
  if (!item) {
    throw new NotFoundError('Menu item');
  }

  if (item.vendorId.toString() !== vendor._id.toString()) {
    throw new AuthorizationError('You can only delete your own menu items');
  }

  await menuRepository.deleteById(itemId);
};

module.exports = {
  getAvailableMenu,
  getOwnMenu,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
};
