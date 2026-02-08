/**
 * User roles enum.
 *
 * Rationale: Centralized role definitions prevent typo-based
 * authorization bugs. Frozen object prevents runtime mutation.
 */

const ROLES = Object.freeze({
  STUDENT: 'student',
  VENDOR: 'vendor',
  ADMIN: 'admin',
});

const ROLE_LIST = Object.values(ROLES);

module.exports = { ROLES, ROLE_LIST };
