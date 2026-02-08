/**
 * TimeSlot controller — thin HTTP boundary for time slot operations.
 *
 * Endpoints:
 *   GET    /api/v1/timeslots         — List active slots (public)
 *   GET    /api/v1/timeslots/all     — List all slots (admin)
 *   GET    /api/v1/timeslots/:id     — Get slot by ID
 *   POST   /api/v1/timeslots         — Create slot (admin)
 *   PUT    /api/v1/timeslots/:id     — Update slot (admin)
 *   DELETE /api/v1/timeslots/:id     — Delete/deactivate slot (admin)
 */

const timeSlotService = require('../services/timeSlotService');
const { toTimeSlotDTO, toTimeSlotListDTO } = require('../dto/timeSlot.dto');
const { sendSuccess } = require('../utils/responseHelper');
const { HTTP_STATUS } = require('../constants');

/**
 * GET /api/v1/timeslots
 * Public: list active time slots.
 */
const listActiveSlots = async (req, res, next) => {
  try {
    const slots = await timeSlotService.listActiveSlots();
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Active time slots retrieved',
      data: toTimeSlotListDTO(slots),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/timeslots/all
 * Admin: list all time slots (including inactive).
 */
const listAllSlots = async (req, res, next) => {
  try {
    const slots = await timeSlotService.listAllSlots();
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'All time slots retrieved',
      data: toTimeSlotListDTO(slots),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/timeslots/:id
 * Get a specific time slot by ID.
 */
const getSlotById = async (req, res, next) => {
  try {
    const slot = await timeSlotService.getSlotById(req.params.id);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Time slot retrieved',
      data: toTimeSlotDTO(slot),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/v1/timeslots
 * Admin: create a new time slot.
 */
const createSlot = async (req, res, next) => {
  try {
    const slot = await timeSlotService.createSlot(req.body);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Time slot created',
      data: toTimeSlotDTO(slot),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/v1/timeslots/:id
 * Admin: update an existing time slot.
 */
const updateSlot = async (req, res, next) => {
  try {
    const slot = await timeSlotService.updateSlot(req.params.id, req.body);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Time slot updated',
      data: toTimeSlotDTO(slot),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/v1/timeslots/:id
 * Admin: delete (deactivate) a time slot.
 */
const deleteSlot = async (req, res, next) => {
  try {
    await timeSlotService.deleteSlot(req.params.id);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Time slot deactivated',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listActiveSlots,
  listAllSlots,
  getSlotById,
  createSlot,
  updateSlot,
  deleteSlot,
};
