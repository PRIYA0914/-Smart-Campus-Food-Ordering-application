/**
 * TimeSlot Data Transfer Objects.
 */

/**
 * Single time slot for client display.
 * @param {import('mongoose').Document} slot
 * @returns {object}
 */
const toTimeSlotDTO = (slot) => ({
  id: slot._id.toString(),
  label: slot.label,
  startTime: slot.startTime,
  endTime: slot.endTime,
  maxOrders: slot.maxOrders,
  isActive: slot.isActive,
});

/**
 * Time slot list.
 * @param {Array<import('mongoose').Document>} slots
 * @returns {{ timeSlots: Array }}
 */
const toTimeSlotListDTO = (slots) => ({
  timeSlots: slots.map(toTimeSlotDTO),
});

module.exports = {
  toTimeSlotDTO,
  toTimeSlotListDTO,
};
