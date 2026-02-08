/**
 * Roles enum — mirrors backend ROLES constant.
 */
export const ROLES = Object.freeze({
  STUDENT: 'student',
  VENDOR: 'vendor',
  ADMIN: 'admin',
});

/**
 * Order statuses — mirrors backend ORDER_STATUS.
 */
export const ORDER_STATUS = Object.freeze({
  PLACED: 'placed',
  ACCEPTED: 'accepted',
  PREPARING: 'preparing',
  READY: 'ready',
  PICKED_UP: 'picked_up',
  CANCELLED: 'cancelled',
});

/**
 * User-facing status labels.
 */
export const STATUS_LABELS = Object.freeze({
  [ORDER_STATUS.PLACED]: 'Placed',
  [ORDER_STATUS.ACCEPTED]: 'Accepted',
  [ORDER_STATUS.PREPARING]: 'Preparing',
  [ORDER_STATUS.READY]: 'Ready for Pickup',
  [ORDER_STATUS.PICKED_UP]: 'Picked Up',
  [ORDER_STATUS.CANCELLED]: 'Cancelled',
});

/**
 * Capacity level labels.
 */
export const CAPACITY_LABELS = Object.freeze({
  idle: 'No Orders',
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
  critical: 'Near Capacity',
});
