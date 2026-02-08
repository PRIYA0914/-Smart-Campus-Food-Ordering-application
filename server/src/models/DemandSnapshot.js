/**
 * DemandSnapshot model — pre-aggregated demand analytics per vendor/slot/day.
 *
 * Design decisions:
 * 1. WHY pre-aggregate instead of real-time $group queries?
 *    Real-time aggregation across orders is O(n) per query. For a vendor
 *    dashboard that auto-refreshes, this becomes expensive at scale.
 *    DemandSnapshot stores pre-computed counts, reducing reads to O(1)
 *    lookups by the compound unique index.
 *
 * 2. Updated incrementally: When an order is placed, the demand service
 *    increments totalOrders and totalItems via $inc (atomic). When an
 *    order is cancelled, it decrements. No full recomputation needed.
 *
 * 3. Compound unique index { vendorId, timeSlotId, date }: Guarantees
 *    exactly one snapshot per vendor per slot per day. Upsert operations
 *    use this index.
 *
 * 4. topItems embedded array: Stores the top 5 most-ordered items
 *    for this slot. Updated on order placement. Enables "Popular items"
 *    display without a separate aggregation query.
 *
 * 5. date stored as Date (midnight UTC): Enables date-range analytics
 *    queries (e.g., "demand trend over last 7 days").
 *
 * Complexity:
 * - Write (on order placement): O(1) — atomic $inc + conditional $set
 * - Read (vendor dashboard):    O(1) — unique index lookup
 * - Storage: O(V × S × D) where V=vendors, S=slots, D=days retained
 *   For 10 vendors × 6 slots × 365 days = 21,900 documents/year — negligible.
 */

const mongoose = require('mongoose');

const topItemSchema = new mongoose.Schema(
  {
    menuItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    count: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const demandSnapshotSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: [true, 'Vendor reference is required'],
    },

    timeSlotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TimeSlot',
      required: [true, 'Time slot reference is required'],
    },

    date: {
      type: Date,
      required: [true, 'Snapshot date is required'],
    },

    totalOrders: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalItems: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalRevenue: {
      type: Number,
      default: 0,
      min: 0,
    },

    topItems: {
      type: [topItemSchema],
      validate: {
        validator: (v) => v.length <= 10,
        message: 'Top items list must not exceed 10 entries',
      },
      default: [],
    },

    peakCapacityPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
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
// Primary: one snapshot per vendor/slot/day (upsert target)
demandSnapshotSchema.index(
  { vendorId: 1, timeSlotId: 1, date: 1 },
  { unique: true }
);

// Analytics: demand trend for a vendor over time
demandSnapshotSchema.index({ vendorId: 1, date: -1 });

// Admin analytics: all vendors for a date
demandSnapshotSchema.index({ date: 1 });

const DemandSnapshot = mongoose.model('DemandSnapshot', demandSnapshotSchema);

module.exports = DemandSnapshot;
