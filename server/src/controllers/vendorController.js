/**
 * Vendor controller — thin HTTP boundary for vendor operations.
 *
 * Endpoints:
 *   POST   /api/v1/vendors         — Admin creates vendor account
 *   GET    /api/v1/vendors          — List active vendors (public)
 *   GET    /api/v1/vendors/all      — List all vendors (admin)
 *   GET    /api/v1/vendors/:id      — Get vendor detail
 *   GET    /api/v1/vendors/me       — Vendor gets own profile
 *   PUT    /api/v1/vendors/:id      — Vendor updates own profile
 *   PATCH  /api/v1/vendors/:id/status — Admin toggles vendor active status
 */

const vendorService = require('../services/vendorService');
const {
  toVendorDetailDTO,
  toVendorListDTO,
  toVendorListResponseDTO,
} = require('../dto/vendor.dto');
const { sendSuccess } = require('../utils/responseHelper');
const { HTTP_STATUS } = require('../constants');

/**
 * POST /api/v1/vendors
 * Admin creates a vendor account (User + Vendor profile).
 */
const createVendor = async (req, res, next) => {
  try {
    const { name, email, password, shopName, description, operatingHours } = req.body;
    const vendor = await vendorService.createVendor({
      name,
      email,
      password,
      shopName,
      description,
      operatingHours,
    });
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Vendor created successfully',
      data: toVendorDetailDTO(vendor),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/vendors
 * List active vendors with pagination.
 */
const listActiveVendors = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const { vendors, total } = await vendorService.listActiveVendors({ page, limit });
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Active vendors retrieved',
      data: toVendorListResponseDTO(vendors.map(toVendorListDTO), page, limit, total),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/vendors/all
 * Admin: list all vendors (including inactive).
 */
const listAllVendors = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const { vendors, total } = await vendorService.listAllVendors({ page, limit });
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'All vendors retrieved',
      data: toVendorListResponseDTO(vendors.map(toVendorListDTO), page, limit, total),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/vendors/me
 * Vendor gets their own profile.
 */
const getOwnProfile = async (req, res, next) => {
  try {
    const vendor = await vendorService.getVendorByUserId(req.user.userId);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Vendor profile retrieved',
      data: toVendorDetailDTO(vendor),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/vendors/:id
 * Get a specific vendor by ID.
 */
const getVendorById = async (req, res, next) => {
  try {
    const vendor = await vendorService.getVendorById(req.params.id);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Vendor retrieved',
      data: toVendorDetailDTO(vendor),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/v1/vendors/:id
 * Vendor updates their own profile.
 */
const updateVendorProfile = async (req, res, next) => {
  try {
    const vendor = await vendorService.updateVendorProfile(
      req.params.id,
      req.user.userId,
      req.body
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Vendor profile updated',
      data: toVendorDetailDTO(vendor),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/vendors/:id/status
 * Admin toggles vendor active status.
 */
const setVendorStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const vendor = await vendorService.setVendorActiveStatus(req.params.id, isActive);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: `Vendor ${isActive ? 'activated' : 'deactivated'}`,
      data: toVendorDetailDTO(vendor),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createVendor,
  listActiveVendors,
  listAllVendors,
  getOwnProfile,
  getVendorById,
  updateVendorProfile,
  setVendorStatus,
};
