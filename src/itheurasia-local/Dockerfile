# syntax=docker/dockerfile:1.7

# ----- 1. Builder stage: compile Next.js to standalone output -----
FROM node:24-alpine AS builder
WORKDIR /app

# Copy lockfile + package.json first for cache-friendly install
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund

# Copy source
COPY . .

# Build with standalone output (next.config.ts already sets output: "standalone")
RUN npm run build

# ----- 2. Runtime stage: only the standalone server + static assets -----
FROM node:24-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NODE_OPTIONS=--max-old-space-size=512

# Standalone server traces its own minimal node_modules. Copy it as-is.
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Drop root, run as nextjs user
RUN addgroup -S nextjs && adduser -S nextjs -G nextjs \
  && chown -R nextjs:nextjs /app \
  && install -d -m 700 -o nextjs -g nextjs /app/data
USER nextjs

EXPOSE 3000

# next standalone server.js — listens on $HOSTNAME:$PORT
CMD ["node", "server.js"]
