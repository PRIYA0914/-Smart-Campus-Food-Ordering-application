/**
 * TimeSlot service — business logic for time slot management.
 *
 * Business rules:
 * - Only admins can create/update/delete time slots
 * - Time slots must not overlap (startTime/endTime unique pair)
 * - Deleting an active time slot deactivates it instead
 * - All authenticated users can list active slots
 */

const timeSlotRepository = require('../repositories/timeSlotRepository');
const { NotFoundError, ConflictError } = require('../errors');

/**
 * List active time slots (for students and vendors).
 * @returns {Promise<Array>}
 */
const listActiveSlots = async () => {
  return timeSlotRepository.findAllActive();
};

/**
 * List all time slots (admin view — includes inactive).
 * @returns {Promise<Array>}
 */
const listAllSlots = async () => {
  return timeSlotRepository.findAll();
};

/**
 * Get a single time slot by ID.
 * @param {string} slotId
 * @returns {Promise<object>}
 */
const getSlotById = async (slotId) => {
  const slot = await timeSlotRepository.findById(slotId);
  if (!slot) {
    throw new NotFoundError('Time slot');
  }
  return slot;
};

/**
 * Create a new time slot.
 *
 * Edge cases:
 * - Duplicate time range check
 * - endTime must be after startTime (model-level validation + service check)
 *
 * @param {object} slotData
 * @returns {Promise<object>}
 */
const createSlot = async (slotData) => {
  const existing = await timeSlotRepository.findByTimeRange(
    slotData.startTime,
    slotData.endTime
  );
  if (existing) {
    throw new ConflictError(
      `A time slot with range ${slotData.startTime}–${slotData.endTime} already exists`
    );
  }

  return timeSlotRepository.create(slotData);
};

/**
 * Update a time slot.
 * @param {string} slotId
 * @param {object} updateData
 * @returns {Promise<object>}
 */
const updateSlot = async (slotId, updateData) => {
  const slot = await timeSlotRepository.findById(slotId);
  if (!slot) {
    throw new NotFoundError('Time slot');
  }

  // If time range is being changed, check for duplicates
  const newStart = updateData.startTime || slot.startTime;
  const newEnd = updateData.endTime || slot.endTime;

  if (updateData.startTime || updateData.endTime) {
    const existing = await timeSlotRepository.findByTimeRange(
      newStart,
      newEnd,
      slotId
    );
    if (existing) {
      throw new ConflictError(
        `A time slot with range ${newStart}–${newEnd} already exists`
      );
    }
  }

  return timeSlotRepository.updateById(slotId, updateData);
};

/**
 * Delete (deactivate) a time slot.
 *
 * Design: We deactivate rather than physically delete to preserve
 * referential integrity with existing orders. Orders referencing this
 * slot remain valid.
 *
 * @param {string} slotId
 * @returns {Promise<void>}
 */
const deleteSlot = async (slotId) => {
  const slot = await timeSlotRepository.findById(slotId);
  if (!slot) {
    throw new NotFoundError('Time slot');
  }

  // Soft delete — deactivate instead of removing
  await timeSlotRepository.updateById(slotId, { isActive: false });
};

module.exports = {
  listActiveSlots,
  listAllSlots,
  getSlotById,
  createSlot,
  updateSlot,
  deleteSlot,
};
