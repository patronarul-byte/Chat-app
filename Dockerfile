# ── Stage 1: Dependencies ────────────────────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app

# Install only production deps first (layer cache optimization)
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# ── Stage 2: Build / Full deps ───────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci && npm cache clean --force
COPY . .

# ── Stage 3: Production image ────────────────────────────────────
FROM node:20-alpine AS production

# Security: non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S chatapp -u 1001

WORKDIR /app

# Copy production dependencies from deps stage
COPY --from=deps --chown=chatapp:nodejs /app/node_modules ./node_modules
COPY --chown=chatapp:nodejs . .

# Create necessary directories
RUN mkdir -p uploads logs && chown -R chatapp:nodejs uploads logs

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:${PORT:-5000}/health || exit 1

USER chatapp

EXPOSE 5000

ENV NODE_ENV=production

CMD ["node", "src/server.js"]
