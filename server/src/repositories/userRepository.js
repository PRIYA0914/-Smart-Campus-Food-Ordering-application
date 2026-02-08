/**
 * User repository — data access layer for User model.
 *
 * Rationale: Encapsulates all Mongoose queries for User.
 * The service layer never calls Mongoose directly. If we migrate
 * to PostgreSQL, only this file changes.
 *
 * All methods return plain objects or Mongoose documents —
 * no HTTP concepts (status codes, request/response) leak in.
 */

const User = require('../models/User');

/**
 * Find a user by email, optionally including hidden fields.
 * @param {string} email
 * @param {string} [select=''] - Additional fields to select (e.g., '+password')
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findByEmail = async (email, select = '') => {
  return User.findOne({ email }).select(select);
};

/**
 * Find a user by ID.
 * @param {string} userId
 * @param {string} [select='']
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findById = async (userId, select = '') => {
  return User.findById(userId).select(select);
};

/**
 * Create a new user.
 * @param {{ name: string, email: string, password: string, role?: string }} userData
 * @returns {Promise<import('mongoose').Document>}
 */
const create = async (userData) => {
  const user = new User(userData);
  return user.save();
};

/**
 * Add a refresh token entry to the user's refreshTokens array.
 * @param {string} userId
 * @param {{ token: string, expiresAt: Date }} tokenData
 * @returns {Promise<import('mongoose').Document>}
 */
const addRefreshToken = async (userId, tokenData) => {
  return User.findByIdAndUpdate(
    userId,
    { $push: { refreshTokens: tokenData } },
    { new: true }
  );
};

/**
 * Remove a specific refresh token from a user.
 * @param {string} userId
 * @param {string} token
 * @returns {Promise<import('mongoose').Document>}
 */
const removeRefreshToken = async (userId, token) => {
  return User.findByIdAndUpdate(
    userId,
    { $pull: { refreshTokens: { token } } },
    { new: true }
  );
};

/**
 * Remove all refresh tokens for a user (force logout all devices).
 * @param {string} userId
 * @returns {Promise<import('mongoose').Document>}
 */
const removeAllRefreshTokens = async (userId) => {
  return User.findByIdAndUpdate(
    userId,
    { $set: { refreshTokens: [] } },
    { new: true }
  );
};

/**
 * Find user by ID and return with refresh tokens included.
 * @param {string} userId
 * @returns {Promise<import('mongoose').Document|null>}
 */
const findByIdWithRefreshTokens = async (userId) => {
  return User.findById(userId).select('+refreshTokens');
};

/**
 * Update user's last login timestamp.
 * @param {string} userId
 * @returns {Promise<import('mongoose').Document>}
 */
const updateLastLogin = async (userId) => {
  return User.findByIdAndUpdate(
    userId,
    { lastLoginAt: new Date() },
    { new: true }
  );
};

/**
 * Remove expired refresh tokens for a user.
 * @param {string} userId
 * @returns {Promise<import('mongoose').Document>}
 */
const cleanExpiredRefreshTokens = async (userId) => {
  return User.findByIdAndUpdate(
    userId,
    { $pull: { refreshTokens: { expiresAt: { $lt: new Date() } } } },
    { new: true }
  );
};

module.exports = {
  findByEmail,
  findById,
  create,
  addRefreshToken,
  removeRefreshToken,
  removeAllRefreshTokens,
  findByIdWithRefreshTokens,
  updateLastLogin,
  cleanExpiredRefreshTokens,
};
