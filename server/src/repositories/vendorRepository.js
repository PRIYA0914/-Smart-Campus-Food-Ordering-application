/**
 * Vendor repository — data access layer for Vendor model.
 *
 * All Mongoose queries for vendor operations are encapsulated here.
 * The service layer never touches Mongoose directly.
 */

const Vendor = require('../models/Vendor');

/**
 * Find a vendor by their linked user ID.
 * @param {string} userId
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findByUserId = async (userId) => {
  return Vendor.findOne({ userId });
};

/**
 * Find a vendor by vendor document ID.
 * @param {string} vendorId
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findById = async (vendorId) => {
  return Vendor.findById(vendorId);
};

/**
 * Find a vendor by ID and populate the linked User document.
 * @param {string} vendorId
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findByIdWithUser = async (vendorId) => {
  return Vendor.findById(vendorId).populate('userId', 'name email role isActive');
};

/**
 * List all active vendors.
 * @param {{ page: number, limit: number }} pagination
 * @returns {Promise<{ vendors: Array, total: number }>}
 */
const findAllActive = async ({ page = 1, limit = 20 } = {}) => {
  const skip = (page - 1) * limit;
  const [vendors, total] = await Promise.all([
    Vendor.find({ isActive: true })
      .sort({ 'rating.average': -1, shopName: 1 })
      .skip(skip)
      .limit(limit),
    Vendor.countDocuments({ isActive: true }),
  ]);
  return { vendors, total };
};

/**
 * List all vendors (admin view — includes inactive).
 * @param {{ page: number, limit: number }} pagination
 * @returns {Promise<{ vendors: Array, total: number }>}
 */
const findAll = async ({ page = 1, limit = 20 } = {}) => {
  const skip = (page - 1) * limit;
  const [vendors, total] = await Promise.all([
    Vendor.find()
      .populate('userId', 'name email isActive')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Vendor.countDocuments(),
  ]);
  return { vendors, total };
};

/**
 * Create a new vendor profile.
 * @param {object} vendorData
 * @returns {Promise<import('mongoose').Document>}
 */
const create = async (vendorData) => {
  const vendor = new Vendor(vendorData);
  return vendor.save();
};

/**
 * Update a vendor by ID.
 * @param {string} vendorId
 * @param {object} updateData
 * @returns {Promise<import('mongoose').Document|null>}
 */
const updateById = async (vendorId, updateData) => {
  return Vendor.findByIdAndUpdate(vendorId, updateData, {
    new: true,
    runValidators: true,
  });
};

/**
 * Update vendor rating statistics.
 * @param {string} vendorId
 * @param {{ average: number, count: number }} rating
 * @returns {Promise<import('mongoose').Document|null>}
 */
const updateRating = async (vendorId, rating) => {
  return Vendor.findByIdAndUpdate(
    vendorId,
    { $set: { rating } },
    { new: true }
  );
};

/**
 * List all active vendors without pagination (for analytics/forecasting).
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findActive = async () => {
  return Vendor.find({ isActive: true })
    .select('_id shopName userId')
    .sort({ shopName: 1 });
};

module.exports = {
  findByUserId,
  findById,
  findByIdWithUser,
  findAllActive,
  findAll,
  create,
  updateById,
  updateRating,
  findActive,
};
