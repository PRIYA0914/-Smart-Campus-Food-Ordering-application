/**
 * Vendor Data Transfer Objects.
 *
 * Shapes vendor data for API responses. Prevents leaking
 * internal fields and provides a stable contract.
 */

/**
 * Vendor profile for student-facing views.
 * @param {import('mongoose').Document} vendor
 * @returns {object}
 */
const toVendorListDTO = (vendor) => ({
  id: vendor._id.toString(),
  shopName: vendor.shopName,
  description: vendor.description,
  cuisineType: vendor.cuisineType,
  operatingHours: vendor.operatingHours,
  preparationTime: vendor.preparationTime,
  rating: vendor.rating,
  isActive: vendor.isActive,
});

/**
 * Vendor detail view (includes user info when populated).
 * @param {import('mongoose').Document} vendor
 * @returns {object}
 */
const toVendorDetailDTO = (vendor) => {
  const dto = toVendorListDTO(vendor);
  if (vendor.userId && typeof vendor.userId === 'object') {
    dto.owner = {
      id: vendor.userId._id.toString(),
      name: vendor.userId.name,
      email: vendor.userId.email,
    };
  }
  return dto;
};

/**
 * Paginated vendor list response.
 * @param {{ vendors: Array, total: number }} data
 * @param {{ page: number, limit: number }} pagination
 * @returns {object}
 */
const toVendorListResponseDTO = ({ vendors, total }, { page, limit }) => ({
  vendors: vendors.map(toVendorListDTO),
  pagination: {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  },
});

module.exports = {
  toVendorListDTO,
  toVendorDetailDTO,
  toVendorListResponseDTO,
};
