/**
 * Auth controller — thin HTTP boundary layer.
 *
 * Principles:
 * - Controllers do NOT contain business logic.
 * - Controllers extract data from req, call a service, and format the response.
 * - Error handling is delegated to the centralized error handler via next().
 * - DTOs transform service results into response shapes.
 */

const authService = require('../services/authService');
const { toAuthResponseDTO, toTokenRefreshDTO, toUserProfileDTO } = require('../dto/auth.dto');
const { sendSuccess } = require('../utils/responseHelper');
const { HTTP_STATUS } = require('../constants');

/**
 * POST /api/v1/auth/register
 * Register a new student account.
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const result = await authService.register({ name, email, password });
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Registration successful',
      data: toAuthResponseDTO(result),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/v1/auth/login
 * Authenticate and receive token pair.
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login({ email, password });
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Login successful',
      data: toAuthResponseDTO(result),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/v1/auth/refresh
 * Exchange a refresh token for a new token pair.
 */
const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const result = await authService.refresh(refreshToken);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Token refreshed',
      data: toTokenRefreshDTO(result),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/v1/auth/logout
 * Revoke the provided refresh token.
 */
const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    await authService.logout(req.user.userId, refreshToken);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Logout successful',
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/auth/me
 * Get the authenticated user's profile.
 */
const getMe = async (req, res, next) => {
  try {
    const user = await authService.getProfile(req.user.userId);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Profile retrieved',
      data: toUserProfileDTO(user),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  login,
  refresh,
  logout,
  getMe,
};
