/**
 * Express application setup.
 *
 * Separated from server.js to enable:
 * 1. Testing the app without starting the HTTP server
 * 2. Clean separation between app configuration and server lifecycle
 *
 * Middleware pipeline order matters — processed top-to-bottom:
 * 1. Request ID — assigns correlation ID before anything logs
 * 2. Security headers (helmet)
 * 3. CORS
 * 4. Rate limiting — applied before body parsing to reject early
 * 5. Body parsing
 * 6. NoSQL injection sanitization (express-mongo-sanitize)
 * 7. HTTP parameter pollution protection (hpp)
 * 8. Request logging — logs all incoming requests with requestId
 * 9. Health check — no auth, no versioning
 * 10. API routes — business logic
 * 11. 404 handler — catches unmatched routes
 * 12. Error handler — must be LAST (Express identifies it by 4 params)
 */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { environment } = require('./config');
const {
  requestId,
  requestLogger,
  errorHandler,
  globalLimiter,
} = require('./middleware');
const { NotFoundError } = require('./errors');
const routes = require('./routes');
const healthRouter = require('./routes/healthRoutes');

const app = express();

// --- 1. Request ID (must be first — everything downstream reads req.requestId) ---
app.use(requestId);

// --- 2. Security headers ---
app.use(helmet());

// --- 3. CORS ---
app.use(
  cors({
    origin: environment.cors.origin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
    credentials: true,
    maxAge: 86400, // 24h preflight cache
  })
);

// --- 4. Rate limiting ---
app.use(globalLimiter);

// --- 5. Body parsing ---
app.use(express.json({ limit: '10kb' })); // Prevent large payload attacks
app.use(express.urlencoded({ extended: false }));

// --- 6 & 7. NoSQL sanitization and HPP ---
// Note: express-mongo-sanitize and hpp are not compatible with Express 5
// (they try to modify req.query which is read-only in Express 5)
// Body sanitization is handled at the validation layer via Joi

// --- 8. Request logging ---
app.use(requestLogger);

// --- 9. Health check (no auth, no versioning) ---
app.use('/health', healthRouter);

// --- 10. API routes ---
app.use('/api/v1', routes);

// --- 11. 404 handler for unmatched routes ---
app.use((req, _res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl}`));
});

// --- 12. Centralized error handler (must be last) ---
app.use(errorHandler);

module.exports = app;
