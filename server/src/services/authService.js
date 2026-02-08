/**
 * Authentication service — core business logic for auth operations.
 *
 * Architecture:
 * - Service layer is the ONLY place business rules execute.
 * - Controllers call services; services call repositories.
 * - Services throw domain errors; controllers don't catch them
 *   (centralized error handler does).
 * - Services are stateless — no instance variables, no side effects
 *   beyond DB writes via repository.
 *
 * Security decisions:
 * - Refresh tokens stored as raw strings (not hashed) because they're
 *   JWTs with signature verification. Hashing would add overhead without
 *   meaningful security gain since the JWT secret already protects integrity.
 * - Max 5 refresh tokens per user (multi-device support with cap).
 * - Expired tokens cleaned on refresh to prevent unbounded growth.
 */

const userRepository = require('../repositories/userRepository');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  getFutureDate,
} = require('../utils');
const { environment } = require('../config');
const { ROLES } = require('../constants');
const {
  AuthenticationError,
  ConflictError,
  NotFoundError,
} = require('../errors');

const MAX_REFRESH_TOKENS = 5;

/**
 * Register a new student user.
 *
 * Business rules:
 * - Only students can self-register (vendors are admin-provisioned)
 * - Email must be unique
 * - Returns tokens immediately (auto-login on registration)
 *
 * @param {{ name: string, email: string, password: string }} registerData
 * @returns {Promise<{ user: object, accessToken: string, refreshToken: string }>}
 */
const register = async ({ name, email, password }) => {
  const existingUser = await userRepository.findByEmail(email);
  if (existingUser) {
    throw new ConflictError('An account with this email already exists');
  }

  const user = await userRepository.create({
    name,
    email,
    password, // Hashed by pre-save hook in User model
    role: ROLES.STUDENT,
  });

  const accessToken = generateAccessToken({
    userId: user._id.toString(),
    role: user.role,
  });

  const refreshToken = generateRefreshToken({
    userId: user._id.toString(),
  });

  await userRepository.addRefreshToken(user._id, {
    token: refreshToken,
    expiresAt: getFutureDate(environment.jwt.refreshExpiry),
  });

  await userRepository.updateLastLogin(user._id);

  return { user, accessToken, refreshToken };
};

/**
 * Authenticate a user with email and password.
 *
 * Business rules:
 * - Account must exist and be active
 * - Password must match
 * - Generates fresh token pair
 * - Trims refresh tokens if exceeding device limit
 *
 * Security: Identical error message for "user not found" and "wrong password"
 * to prevent email enumeration.
 *
 * @param {{ email: string, password: string }} loginData
 * @returns {Promise<{ user: object, accessToken: string, refreshToken: string }>}
 */
const login = async ({ email, password }) => {
  const user = await userRepository.findByEmail(email, '+password +refreshTokens');
  if (!user) {
    throw new AuthenticationError('Invalid email or password');
  }

  if (!user.isActive) {
    throw new AuthenticationError('Account has been deactivated');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AuthenticationError('Invalid email or password');
  }

  // Clean expired tokens before adding new one
  await userRepository.cleanExpiredRefreshTokens(user._id);

  // Enforce max device limit — remove oldest if at cap
  if (user.refreshTokens && user.refreshTokens.length >= MAX_REFRESH_TOKENS) {
    const oldestToken = user.refreshTokens[0].token;
    await userRepository.removeRefreshToken(user._id, oldestToken);
  }

  const accessToken = generateAccessToken({
    userId: user._id.toString(),
    role: user.role,
  });

  const refreshToken = generateRefreshToken({
    userId: user._id.toString(),
  });

  await userRepository.addRefreshToken(user._id, {
    token: refreshToken,
    expiresAt: getFutureDate(environment.jwt.refreshExpiry),
  });

  await userRepository.updateLastLogin(user._id);

  return { user, accessToken, refreshToken };
};

/**
 * Refresh an access token using a valid refresh token.
 *
 * Business rules:
 * - Refresh token must be valid (signature + expiry)
 * - Token must exist in user's stored tokens (not revoked)
 * - Old refresh token is removed (rotation)
 * - New token pair is issued
 *
 * @param {string} oldRefreshToken
 * @returns {Promise<{ accessToken: string, refreshToken: string }>}
 */
const refresh = async (oldRefreshToken) => {
  let decoded;
  try {
    decoded = verifyRefreshToken(oldRefreshToken);
  } catch {
    throw new AuthenticationError('Invalid or expired refresh token');
  }

  const user = await userRepository.findByIdWithRefreshTokens(decoded.userId);
  if (!user) {
    throw new AuthenticationError('User not found');
  }

  if (!user.isActive) {
    throw new AuthenticationError('Account has been deactivated');
  }

  // Verify the token exists in stored tokens (not already rotated/revoked)
  const storedToken = user.refreshTokens.find(
    (rt) => rt.token === oldRefreshToken
  );

  if (!storedToken) {
    // Potential token reuse attack — revoke all tokens for this user
    await userRepository.removeAllRefreshTokens(user._id);
    throw new AuthenticationError(
      'Refresh token not recognized. All sessions have been revoked for security.'
    );
  }

  // Rotate: remove old, issue new
  await userRepository.removeRefreshToken(user._id, oldRefreshToken);

  const accessToken = generateAccessToken({
    userId: user._id.toString(),
    role: user.role,
  });

  const newRefreshToken = generateRefreshToken({
    userId: user._id.toString(),
  });

  await userRepository.addRefreshToken(user._id, {
    token: newRefreshToken,
    expiresAt: getFutureDate(environment.jwt.refreshExpiry),
  });

  return { accessToken, refreshToken: newRefreshToken };
};

/**
 * Logout — revoke a specific refresh token.
 *
 * @param {string} userId
 * @param {string} refreshToken
 * @returns {Promise<void>}
 */
const logout = async (userId, refreshToken) => {
  await userRepository.removeRefreshToken(userId, refreshToken);
};

/**
 * Get the current user's profile.
 *
 * @param {string} userId
 * @returns {Promise<object>}
 */
const getProfile = async (userId) => {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new NotFoundError('User');
  }
  return user;
};

module.exports = {
  register,
  login,
  refresh,
  logout,
  getProfile,
};
