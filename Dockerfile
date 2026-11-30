# ── Stage 1: build ─────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copy workspace manifests first (cache-friendly layer)
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/streak/package.json ./packages/streak/
COPY packages/types/package.json ./packages/types/

# Install all workspace dependencies
RUN pnpm install --frozen-lockfile --filter api --filter @devotional/streak --filter @devotional/types

# Copy source
COPY apps/api ./apps/api
COPY packages/streak ./packages/streak
COPY packages/types ./packages/types
COPY tsconfig.base.json ./

# Build
RUN pnpm --filter @devotional/streak build
RUN pnpm --filter @devotional/types build
RUN pnpm --filter api build

# ── Stage 2: production image ────────────────────────────────────────────────────
FROM node:20-alpine AS runner

RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copy workspace manifests for prod install
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/streak/package.json ./packages/streak/
COPY packages/types/package.json ./packages/types/

# Production-only deps
RUN pnpm install --frozen-lockfile --prod --filter api --filter @devotional/streak --filter @devotional/types

# Copy built artefacts
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/packages/streak/dist ./packages/streak/dist
COPY --from=builder /app/packages/types/dist ./packages/types/dist

# Non-root user
RUN addgroup -S app && adduser -S app -G app
USER app

WORKDIR /app/apps/api

EXPOSE 3000

ENV NODE_ENV=production

CMD ["node", "dist/server.js"]
