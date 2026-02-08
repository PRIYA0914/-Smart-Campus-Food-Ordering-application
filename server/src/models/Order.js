/**
 * Order model — a student's food order placed with a vendor for a time slot.
 *
 * Design decisions:
 * 1. Items EMBEDDED (not referenced): Order items are a point-in-time
 *    snapshot. If the vendor later changes a menu item's price or name,
 *    the order must retain the original values. Embedding guarantees
 *    immutability without versioning complexity.
 *
 * 2. Status as string enum with transitions: The ORDER_TRANSITIONS
 *    constant (in constants/orderStatus.js) defines the valid state
 *    machine. The service layer enforces transitions — the model only
 *    validates that the value is one of the allowed statuses.
 *
 * 3. totalAmount computed on creation: Calculated in the service layer
 *    (sum of item.price * item.quantity) and stored. This avoids
 *    recomputation on every read and guarantees the total matches
 *    the original prices at order time.
 *
 * 4. specialInstructions at order level (not per item): Simpler UX
 *    for a campus food app. Per-item instructions add complexity
 *    without proportional value at this scale.
 *
 * 5. Compound indexes designed for the two primary access patterns:
 *    - Student: "My recent orders" → { studentId, createdAt desc }
 *    - Vendor: "Today's orders by slot and status" → { vendorId, timeSlotId, status }
 *
 * 6. orderDate as Date (not string): Enables date-range queries for
 *    analytics. Stored as the date portion only (midnight UTC) for
 *    the day the order is to be picked up.
 */

const mongoose = require('mongoose');
const { ORDER_STATUS } = require('../constants');

const ORDER_STATUS_LIST = Object.values(ORDER_STATUS);

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: [true, 'Menu item reference is required'],
    },

    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
    },

    price: {
      type: Number,
      required: [true, 'Item price is required'],
      min: [0.01, 'Price must be greater than 0'],
    },

    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
      max: [20, 'Quantity must not exceed 20 per item'],
      validate: {
        validator: Number.isInteger,
        message: 'Quantity must be a whole number',
      },
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required'],
      immutable: true,
    },

    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: [true, 'Vendor reference is required'],
      immutable: true,
    },

    timeSlotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TimeSlot',
      required: [true, 'Time slot reference is required'],
      immutable: true,
    },

    items: {
      type: [orderItemSchema],
      validate: {
        validator: (v) => v.length > 0 && v.length <= 20,
        message: 'Order must have between 1 and 20 items',
      },
      required: [true, 'Order items are required'],
    },

    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0.01, 'Total amount must be greater than 0'],
    },

    status: {
      type: String,
      enum: {
        values: ORDER_STATUS_LIST,
        message: 'Status must be one of: ' + ORDER_STATUS_LIST.join(', '),
      },
      default: ORDER_STATUS.PLACED,
    },

    orderDate: {
      type: Date,
      required: [true, 'Order date is required'],
    },

    specialInstructions: {
      type: String,
      trim: true,
      maxlength: [300, 'Special instructions must not exceed 300 characters'],
      default: '',
    },

    statusHistory: [
      {
        status: {
          type: String,
          enum: ORDER_STATUS_LIST,
          required: true,
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
        _id: false,
      },
    ],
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
// Student's order history (newest first)
orderSchema.index({ studentId: 1, createdAt: -1 });

// Vendor dashboard: orders filtered by slot + status
orderSchema.index({ vendorId: 1, timeSlotId: 1, status: 1 });

// Vendor order history (newest first)
orderSchema.index({ vendorId: 1, createdAt: -1 });

// Analytics: orders by date
orderSchema.index({ orderDate: 1, vendorId: 1 });

// --- Pre-save Hook: Initialize status history ---
orderSchema.pre('save', function preSaveStatusHistory(next) {
  if (this.isNew && this.statusHistory.length === 0) {
    this.statusHistory.push({
      status: this.status,
      timestamp: new Date(),
    });
  }
  return next();
});

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
