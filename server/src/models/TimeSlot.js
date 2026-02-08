/**
 * TimeSlot model — admin-configured pickup time windows.
 *
 * Design decisions:
 * 1. First-class entity (not embedded): Time slots are shared across
 *    all vendors and central to demand aggregation. They're admin-
 *    configured and referenced by orders and demand snapshots.
 *    Embedding would cause massive data duplication.
 *
 * 2. Times stored as HH:MM strings (not Date): Time slots repeat
 *    daily. Storing full Date objects would require daily regeneration.
 *    HH:MM strings represent the abstract concept of "the 12:00–12:30
 *    slot" independent of any specific date.
 *
 * 3. maxOrders per slot: Prevents over-subscription. The demand
 *    service checks this cap before allowing order placement.
 *    Set to null for unlimited (opt-in capacity control).
 *
 * 4. label field: Human-readable name (e.g., "Lunch Early", "Snack
 *    Break"). The frontend displays this instead of raw time ranges.
 *
 * 5. Unique constraint on { startTime, endTime }: Prevents duplicate
 *    slot definitions. Two slots cannot have identical boundaries.
 */

const mongoose = require('mongoose');

const timeSlotSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: [true, 'Time slot label is required'],
      trim: true,
      minlength: [2, 'Label must be at least 2 characters'],
      maxlength: [50, 'Label must not exceed 50 characters'],
    },

    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM format (24h)'],
    },

    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM format (24h)'],
      validate: {
        validator: function validateEndAfterStart(value) {
          return value > this.startTime;
        },
        message: 'End time must be after start time',
      },
    },

    maxOrders: {
      type: Number,
      default: null, // null = unlimited
      min: [1, 'Max orders must be at least 1'],
      validate: {
        validator: (v) => v === null || Number.isInteger(v),
        message: 'Max orders must be a whole number or null',
      },
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// --- Indexes ---
timeSlotSchema.index({ startTime: 1, endTime: 1 }, { unique: true });
timeSlotSchema.index({ isActive: 1 });

const TimeSlot = mongoose.model('TimeSlot', timeSlotSchema);

module.exports = TimeSlot;
