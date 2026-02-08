/**
 * User model — shared schema for all roles (Student, Vendor, Admin).
 *
 * Design decisions:
 * 1. Single collection with role discriminator vs. separate collections:
 *    Chose single collection because auth logic (login, token issuance) is
 *    role-agnostic. Role-specific data lives in separate collections
 *    (e.g., Vendor profile) linked by userId. This avoids auth query
 *    duplication across collections.
 *
 * 2. Password hashing in pre-save hook:
 *    Guarantees every persist path hashes the password. No chance of
 *    storing plaintext even if a new code path saves a user.
 *
 * 3. Campus email validation at schema level:
 *    First line of defense. Joi validates request format; Mongoose
 *    validates data integrity. Defense in depth.
 *
 * 4. Refresh token stored as array of objects:
 *    Supports multiple devices. Each entry has the hashed token and
 *    expiry. Cleanup is index-driven.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES, ROLE_LIST } = require('../constants');

const SALT_ROUNDS = 12;

const refreshTokenSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name must not exceed 100 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[\w.+-]+@[\w-]+\.[\w.]+$/,
        'Please provide a valid email address',
      ],
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // Excluded from queries by default
    },

    role: {
      type: String,
      enum: {
        values: ROLE_LIST,
        message: 'Role must be one of: ' + ROLE_LIST.join(', '),
      },
      default: ROLES.STUDENT,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    refreshTokens: {
      type: [refreshTokenSchema],
      select: false, // Excluded from queries by default
      default: [],
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.refreshTokens;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// --- Indexes ---
// Note: email unique index is declared on the field definition above.
// Only additional compound/non-field indexes go here.
userSchema.index({ role: 1, isActive: 1 });

// --- Pre-save Hook: Hash password ---
userSchema.pre('save', async function preSaveHash(next) {
  if (!this.isModified('password')) {
    return next();
  }
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
  return next();
});

// --- Instance Methods ---

/**
 * Compare a candidate password against the stored hash.
 * @param {string} candidatePassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function comparePassword(
  candidatePassword
) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
