/**
 * Order Data Transfer Objects.
 */

/**
 * Single order for client display.
 * @param {import('mongoose').Document} order
 * @returns {object}
 */
const toOrderDTO = (order) => {
  const dto = {
    id: order._id.toString(),
    vendorId: order.vendorId,
    timeSlotId: order.timeSlotId,
    items: order.items.map((item) => ({
      menuItemId: item.menuItemId.toString(),
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    })),
    totalAmount: order.totalAmount,
    status: order.status,
    orderDate: order.orderDate,
    specialInstructions: order.specialInstructions,
    statusHistory: order.statusHistory,
    createdAt: order.createdAt,
  };

  // If vendorId is populated (object), extract shop name
  if (order.vendorId && typeof order.vendorId === 'object') {
    dto.vendor = {
      id: order.vendorId._id.toString(),
      shopName: order.vendorId.shopName,
    };
    dto.vendorId = order.vendorId._id.toString();
  }

  // If timeSlotId is populated
  if (order.timeSlotId && typeof order.timeSlotId === 'object') {
    dto.timeSlot = {
      id: order.timeSlotId._id.toString(),
      label: order.timeSlotId.label,
      startTime: order.timeSlotId.startTime,
      endTime: order.timeSlotId.endTime,
    };
    dto.timeSlotId = order.timeSlotId._id.toString();
  }

  // If studentId is populated (vendor view)
  if (order.studentId && typeof order.studentId === 'object') {
    dto.student = {
      id: order.studentId._id.toString(),
      name: order.studentId.name,
      email: order.studentId.email,
    };
    dto.studentId = order.studentId._id.toString();
  } else {
    dto.studentId = order.studentId ? order.studentId.toString() : undefined;
  }

  return dto;
};

/**
 * Paginated order list response.
 * @param {{ orders: Array, total: number }} data
 * @param {{ page: number, limit: number }} pagination
 * @returns {object}
 */
const toOrderListDTO = ({ orders, total }, { page, limit }) => ({
  orders: orders.map(toOrderDTO),
  pagination: {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  },
});

module.exports = {
  toOrderDTO,
  toOrderListDTO,
};
