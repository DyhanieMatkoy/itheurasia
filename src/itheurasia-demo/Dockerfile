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

COPY --from=builder /app/protected-server.mjs /app/demo-snapshot.mjs ./

RUN addgroup -S -g 10001 nextjs && adduser -S -D -H -u 10001 -G nextjs nextjs \
  && install -d -m 700 -o 10001 -g 10001 /app/.next/cache
USER 10001:10001

EXPOSE 3000

CMD ["node", "protected-server.mjs"]
