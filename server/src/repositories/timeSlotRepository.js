/**
 * TimeSlot repository — data access layer for TimeSlot model.
 */

const TimeSlot = require('../models/TimeSlot');

/**
 * Find a time slot by ID.
 * @param {string} slotId
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findById = async (slotId) => {
  return TimeSlot.findById(slotId);
};

/**
 * List all active time slots, sorted by start time.
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findAllActive = async () => {
  return TimeSlot.find({ isActive: true }).sort({ startTime: 1 });
};

/**
 * List all time slots (admin view — includes inactive).
 * @returns {Promise<Array<import('mongoose').Document>>}
 */
const findAll = async () => {
  return TimeSlot.find().sort({ startTime: 1 });
};

/**
 * Create a new time slot.
 * @param {object} slotData
 * @returns {Promise<import('mongoose').Document>}
 */
const create = async (slotData) => {
  const slot = new TimeSlot(slotData);
  return slot.save();
};

/**
 * Update a time slot by ID.
 * @param {string} slotId
 * @param {object} updateData
 * @returns {Promise<import('mongoose').Document|null>}
 */
const updateById = async (slotId, updateData) => {
  return TimeSlot.findByIdAndUpdate(slotId, updateData, {
    new: true,
    runValidators: true,
  });
};

/**
 * Delete a time slot by ID.
 * @param {string} slotId
 * @returns {Promise<import('mongoose').Document|null>}
 */
const deleteById = async (slotId) => {
  return TimeSlot.findByIdAndDelete(slotId);
};

/**
 * Check if a slot with the same time boundaries already exists.
 * @param {string} startTime
 * @param {string} endTime
 * @param {string} [excludeId] - Exclude this ID (for updates)
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findByTimeRange = async (startTime, endTime, excludeId = null) => {
  const query = { startTime, endTime };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  return TimeSlot.findOne(query);
};

module.exports = {
  findById,
  findAllActive,
  findAll,
  create,
  updateById,
  deleteById,
  findByTimeRange,
};
