/**
 * Token type constants.
 *
 * Rationale: Embedded in JWT payload to distinguish token purpose.
 * Prevents misuse of a refresh token as an access token.
 */

const TOKEN_TYPES = Object.freeze({
  ACCESS: 'access',
  REFRESH: 'refresh',
});

module.exports = { TOKEN_TYPES };
