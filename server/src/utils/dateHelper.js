/**
 * Date utility functions.
 *
 * Used for token expiry calculations and time-slot operations.
 */

/**
 * Parse a duration string (e.g., '15m', '7d') to milliseconds.
 * @param {string} duration
 * @returns {number} milliseconds
 */
const parseDuration = (duration) => {
  const units = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) {
    throw new Error(`Invalid duration format: ${duration}`);
  }
  return parseInt(match[1], 10) * units[match[2]];
};

/**
 * Get a Date object offset from now.
 * @param {string} duration - e.g., '7d'
 * @returns {Date}
 */
const getFutureDate = (duration) => {
  return new Date(Date.now() + parseDuration(duration));
};

module.exports = { parseDuration, getFutureDate };
