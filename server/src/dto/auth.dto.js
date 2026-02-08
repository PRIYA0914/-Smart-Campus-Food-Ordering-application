/**
 * Auth Data Transfer Objects.
 *
 * Rationale: DTOs define the exact shape of data entering and
 * leaving the auth boundary. They prevent leaking internal model
 * fields (password, refreshTokens, __v) to the client and provide
 * a stable API contract independent of DB schema changes.
 */

/**
 * Transform a User document into a safe client-facing profile object.
 * @param {import('mongoose').Document} user - Mongoose user document
 * @returns {{ id: string, name: string, email: string, role: string, isActive: boolean, createdAt: Date }}
 */
const toUserProfileDTO = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

/**
 * Transform auth result into login response shape.
 * @param {object} params
 * @param {import('mongoose').Document} params.user
 * @param {string} params.accessToken
 * @param {string} params.refreshToken
 * @returns {{ user: object, tokens: { accessToken: string, refreshToken: string } }}
 */
const toAuthResponseDTO = ({ user, accessToken, refreshToken }) => ({
  user: toUserProfileDTO(user),
  tokens: {
    accessToken,
    refreshToken,
  },
});

/**
 * Transform token refresh result.
 * @param {object} params
 * @param {string} params.accessToken
 * @param {string} params.refreshToken
 * @returns {{ tokens: { accessToken: string, refreshToken: string } }}
 */
const toTokenRefreshDTO = ({ accessToken, refreshToken }) => ({
  tokens: {
    accessToken,
    refreshToken,
  },
});

module.exports = {
  toUserProfileDTO,
  toAuthResponseDTO,
  toTokenRefreshDTO,
};
