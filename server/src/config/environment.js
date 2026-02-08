/**
 * Environment configuration loader with validation.
 *
 * Rationale: Fail fast at startup if required env vars are missing,
 * rather than encountering cryptic runtime errors. All config is
 * centralized here — no process.env reads elsewhere in the codebase.
 */

const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/** @type {string[]} */
const REQUIRED_VARS = [
  'MONGODB_URI',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
];

const missing = REQUIRED_VARS.filter((key) => !process.env[key]);
if (missing.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in all values.'
  );
}

const environment = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,

  mongodb: {
    uri: process.env.MONGODB_URI,
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  },

  cors: {
    // Support multiple origins for development (Expo web can run on different ports)
    origin: process.env.CORS_ORIGIN 
      ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
      : ['http://localhost:8081', 'http://localhost:19006', 'http://localhost:3000'],
  },

  logging: {
    level: process.env.LOG_LEVEL || 'debug',
  },

  /** @returns {boolean} */
  get isProduction() {
    return this.nodeEnv === 'production';
  },

  /** @returns {boolean} */
  get isDevelopment() {
    return this.nodeEnv === 'development';
  },
});

module.exports = environment;
