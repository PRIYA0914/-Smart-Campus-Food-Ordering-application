/**
 * MenuItem model — individual food items offered by a vendor.
 *
 * Design decisions:
 * 1. Referenced from Vendor (not embedded): A vendor may have 50+
 *    menu items. Embedding would cause the Vendor document to grow
 *    unboundedly and make per-item updates expensive (full array
 *    rewrite). Referenced documents allow atomic per-item updates
 *    and efficient pagination.
 *
 * 2. Category as a free-form string (not enum): Campus vendors serve
 *    diverse cuisine types. Hardcoding categories limits flexibility.
 *    The frontend groups items by category at display time.
 *
 * 3. Price stored as Number (not Decimal128): For a campus food app,
 *    prices are in whole rupees/dollars. Floating point precision
 *    issues at this scale are negligible. For a payment-integrated
 *    system, Decimal128 or integer cents would be appropriate.
 *
 * 4. isAvailable flag: Allows vendors to temporarily hide items
 *    (e.g., out of stock) without deleting them. Preserves order
 *    history references.
 *
 * 5. Compound index on { vendorId, isAvailable }: The primary query
 *    pattern is "show me available items for vendor X". This index
 *    covers that query entirely (covered query — no collection scan).
 */

const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: [true, 'Vendor reference is required'],
      immutable: true, // Item cannot be transferred to another vendor
    },

    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: [2, 'Item name must be at least 2 characters'],
      maxlength: [100, 'Item name must not exceed 100 characters'],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description must not exceed 300 characters'],
      default: '',
    },

    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0.01, 'Price must be greater than 0'],
      max: [10000, 'Price must not exceed 10000'],
    },

    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [50, 'Category must not exceed 50 characters'],
    },

    isVegetarian: {
      type: Boolean,
      default: false,
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    preparationTime: {
      type: Number,
      min: [1, 'Preparation time must be at least 1 minute'],
      max: [120, 'Preparation time must not exceed 120 minutes'],
      default: null, // Falls back to vendor's default if null
    },

    imageUrl: {
      type: String,
      trim: true,
      default: null,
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
// Primary query: "available items for vendor X"
menuItemSchema.index({ vendorId: 1, isAvailable: 1 });
// Secondary query: "items by category for vendor X"
menuItemSchema.index({ vendorId: 1, category: 1 });

const MenuItem = mongoose.model('MenuItem', menuItemSchema);

module.exports = MenuItem;
