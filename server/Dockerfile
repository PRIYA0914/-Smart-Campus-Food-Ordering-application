# Use official Node.js image as base
# Node.js 22 LTS (latest stable) - slim variant to minimize image size
FROM node:22-alpine AS base

WORKDIR /app

# Labels for image metadata
LABEL maintainer="Smart Campus Food Chain"
LABEL description="Smart Campus Food Chain API Server"
LABEL version="1.0.0"

# --- Build stage ---
FROM base AS builder

# Install dependencies (all, including devDependencies for ESLint)
COPY package*.json ./
RUN npm ci --omit=optional

# Copy source code
COPY . .

# Run linting to catch issues early
RUN npm run lint

# --- Production stage ---
FROM base AS production

# Set production environment
ENV NODE_ENV=production

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev --omit=optional && \
    npm cache clean --force

# Copy application from builder stage
COPY --from=builder --chown=nodejs:nodejs /app/src ./src
COPY --from=builder --chown=nodejs:nodejs /app/server.js ./server.js

# Switch to non-root user
USER nodejs

# Health check endpoint
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:5000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Expose port (must match PORT env var)
EXPOSE 5000

# Start application
CMD ["node", "server.js"]
