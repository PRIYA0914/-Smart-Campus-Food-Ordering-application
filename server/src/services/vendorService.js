/**
 * Vendor service — business logic for vendor management.
 *
 * Business rules:
 * - Only admins can create vendor accounts (via admin routes)
 * - Creating a vendor also creates a User with role=vendor
 * - Vendors can update their own profile (not other vendors')
 * - Admins can activate/deactivate vendors
 * - Students see only active vendors
 */

const vendorRepository = require('../repositories/vendorRepository');
const userRepository = require('../repositories/userRepository');
const { ROLES } = require('../constants');
const {
  NotFoundError,
  ConflictError,
  AuthorizationError,
} = require('../errors');

/**
 * Create a vendor account (admin operation).
 *
 * Creates both the User (with vendor role) and the Vendor profile
 * in sequence. If the vendor profile creation fails, the user is
 * still created — the admin can retry creating the vendor profile.
 *
 * @param {object} data
 * @param {string} data.name - Owner's name
 * @param {string} data.email - Owner's email (for login)
 * @param {string} data.password - Initial password
 * @param {string} data.shopName
 * @param {string} [data.description]
 * @param {string[]} [data.cuisineType]
 * @param {{ open: string, close: string }} data.operatingHours
 * @param {number} data.preparationTime
 * @returns {Promise<{ user: object, vendor: object }>}
 */
const createVendor = async ({
  name,
  email,
  password,
  shopName,
  description,
  cuisineType,
  operatingHours,
  preparationTime,
}) => {
  // Check for duplicate email
  const existingUser = await userRepository.findByEmail(email);
  if (existingUser) {
    throw new ConflictError('An account with this email already exists');
  }

  // Create the user with vendor role
  const user = await userRepository.create({
    name,
    email,
    password,
    role: ROLES.VENDOR,
  });

  // Create the vendor profile
  const vendor = await vendorRepository.create({
    userId: user._id,
    shopName,
    description: description || '',
    cuisineType: cuisineType || [],
    operatingHours,
    preparationTime,
  });

  return { user, vendor };
};

/**
 * List vendors visible to students (active only).
 * @param {{ page: number, limit: number }} pagination
 * @returns {Promise<{ vendors: Array, total: number }>}
 */
const listActiveVendors = async (pagination) => {
  return vendorRepository.findAllActive(pagination);
};

/**
 * List all vendors (admin view — includes inactive).
 * @param {{ page: number, limit: number }} pagination
 * @returns {Promise<{ vendors: Array, total: number }>}
 */
const listAllVendors = async (pagination) => {
  return vendorRepository.findAll(pagination);
};

/**
 * Get vendor details by vendor ID.
 * @param {string} vendorId
 * @returns {Promise<object>}
 */
const getVendorById = async (vendorId) => {
  const vendor = await vendorRepository.findByIdWithUser(vendorId);
  if (!vendor) {
    throw new NotFoundError('Vendor');
  }
  return vendor;
};

/**
 * Get vendor profile for the currently logged-in vendor user.
 * @param {string} userId - The user's auth ID
 * @returns {Promise<object>}
 */
const getVendorByUserId = async (userId) => {
  const vendor = await vendorRepository.findByUserId(userId);
  if (!vendor) {
    throw new NotFoundError('Vendor profile');
  }
  return vendor;
};

/**
 * Update vendor profile (vendor updates their own shop).
 *
 * Ownership check: the requesting user's vendor profile must match
 * the vendor being updated.
 *
 * @param {string} vendorId
 * @param {string} requestingUserId - The authenticated user's ID
 * @param {object} updateData - Fields to update
 * @returns {Promise<object>}
 */
const updateVendorProfile = async (vendorId, requestingUserId, updateData) => {
  const vendor = await vendorRepository.findById(vendorId);
  if (!vendor) {
    throw new NotFoundError('Vendor');
  }

  // Ownership check
  if (vendor.userId.toString() !== requestingUserId) {
    throw new AuthorizationError('You can only update your own vendor profile');
  }

  // Prevent updating immutable fields
  delete updateData.userId;
  delete updateData.rating;

  const updated = await vendorRepository.updateById(vendorId, updateData);
  return updated;
};

/**
 * Admin: activate or deactivate a vendor.
 * Also toggles the linked User's isActive status.
 *
 * @param {string} vendorId
 * @param {boolean} isActive
 * @returns {Promise<object>}
 */
const setVendorActiveStatus = async (vendorId, isActive) => {
  const vendor = await vendorRepository.findById(vendorId);
  if (!vendor) {
    throw new NotFoundError('Vendor');
  }

  await vendorRepository.updateById(vendorId, { isActive });

  // Also update the linked user's active status
  const user = await userRepository.findById(vendor.userId.toString());
  if (user) {
    user.isActive = isActive;
    await user.save();
  }

  return vendorRepository.findByIdWithUser(vendorId);
};

module.exports = {
  createVendor,
  listActiveVendors,
  listAllVendors,
  getVendorById,
  getVendorByUserId,
  updateVendorProfile,
  setVendorActiveStatus,
};
