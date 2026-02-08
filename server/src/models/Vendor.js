/**
 * Vendor model — extended profile for users with role 'vendor'.
 *
 * Design decisions:
 * 1. Separate from User: Auth data (email/password) lives in User.
 *    Business profile data (shop name, description, operating hours)
 *    lives here. This respects SRP — User handles identity, Vendor
 *    handles business context.
 *
 * 2. userId is unique: Enforces strict 1:1 between User and Vendor.
 *    A user can only have one vendor profile.
 *
 * 3. operatingHours as embedded subdocument: Tightly coupled to the
 *    vendor entity, never queried independently, and small in size.
 *    Embedding avoids unnecessary joins.
 *
 * 4. preparationTime in minutes: Used by the frontend to show
 *    estimated ready times and by demand logic to calculate slot
 *    capacity. Integer minutes strike a balance between granularity
 *    and simplicity.
 */

const mongoose = require('mongoose');

const operatingHoursSchema = new mongoose.Schema(
  {
    open: {
      type: String,
      required: [true, 'Opening time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM format (24h)'],
    },
    close: {
      type: String,
      required: [true, 'Closing time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM format (24h)'],
    },
  },
  { _id: false }
);

const vendorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
      immutable: true, // Cannot reassign a vendor to a different user
    },

    shopName: {
      type: String,
      required: [true, 'Shop name is required'],
      trim: true,
      minlength: [2, 'Shop name must be at least 2 characters'],
      maxlength: [100, 'Shop name must not exceed 100 characters'],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description must not exceed 500 characters'],
      default: '',
    },

    cuisineType: {
      type: [String],
      validate: {
        validator: (v) => v.length <= 5,
        message: 'A vendor can have at most 5 cuisine types',
      },
      default: [],
    },

    operatingHours: {
      type: operatingHoursSchema,
      required: [true, 'Operating hours are required'],
    },

    preparationTime: {
      type: Number,
      required: [true, 'Average preparation time is required'],
      min: [1, 'Preparation time must be at least 1 minute'],
      max: [120, 'Preparation time must not exceed 120 minutes'],
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    rating: {
      average: {
        type: Number,
        default: 0,
        min: 0,
        max: 5,
      },
      count: {
        type: Number,
        default: 0,
        min: 0,
      },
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
// userId unique index is declared on the field definition.
vendorSchema.index({ isActive: 1 });
vendorSchema.index({ 'rating.average': -1 }); // Sort by top-rated

const Vendor = mongoose.model('Vendor', vendorSchema);

module.exports = Vendor;
