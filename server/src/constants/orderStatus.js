/**
 * Order status state machine.
 *
 * Rationale: Explicit status enum with allowed transitions
 * prevents invalid state changes at the service layer.
 */

const ORDER_STATUS = Object.freeze({
  PLACED: 'placed',
  ACCEPTED: 'accepted',
  PREPARING: 'preparing',
  READY: 'ready',
  PICKED_UP: 'picked_up',
  CANCELLED: 'cancelled',
});

/**
 * Valid state transitions. Key = current status, Value = allowed next statuses.
 */
const ORDER_TRANSITIONS = Object.freeze({
  [ORDER_STATUS.PLACED]: [ORDER_STATUS.ACCEPTED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.ACCEPTED]: [ORDER_STATUS.PREPARING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PREPARING]: [ORDER_STATUS.READY],
  [ORDER_STATUS.READY]: [ORDER_STATUS.PICKED_UP],
  [ORDER_STATUS.PICKED_UP]: [],
  [ORDER_STATUS.CANCELLED]: [],
});

module.exports = { ORDER_STATUS, ORDER_TRANSITIONS };
