/**
 * MongoDB connection setup using Mongoose.
 *
 * Rationale: Isolated DB config allows swapping connection strategies
 * (e.g., replica sets, connection pooling) without touching app logic.
 * Graceful shutdown hooks prevent connection leaks in production.
 */

const mongoose = require('mongoose');
const environment = require('./environment');

/**
 * Connect to MongoDB Atlas.
 * @returns {Promise<void>}
 */
const connectDatabase = async () => {
  try {
    await mongoose.connect(environment.mongodb.uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.info(`[DB] Connected to MongoDB (${environment.nodeEnv})`);
  } catch (error) {
    console.error('[DB] Connection failed:', error.message);
    process.exit(1);
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('[DB] MongoDB disconnected');
});

mongoose.connection.on('error', (err) => {
  console.error('[DB] MongoDB error:', err.message);
});

module.exports = { connectDatabase };
