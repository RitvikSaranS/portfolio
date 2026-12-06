# One Dockerfile for the whole monorepo, with two final targets: `api` and `web`.
# Built on the server itself (ARM64 / Graviton), so no cross-compiling is needed.

FROM node:24-bookworm-slim AS base
# openssl is needed by the Prisma CLI (migrations)
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---- install every workspace + build the shared contracts package ----
FROM base AS source
COPY . .
# The API's postinstall runs `prisma generate`; it only needs the schema, not a live DB.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm ci
RUN npm run build -w @portfolio/shared

# ---- API ----
FROM source AS api
RUN npm run build -w api
ENV NODE_ENV=production
WORKDIR /app/apps/api
EXPOSE 4000
# Apply pending migrations, then start the server.
CMD ["sh", "-c", "npx prisma migrate deploy --config ./prisma7.config.ts && exec node dist/main.js"]

# ---- Web ----
FROM source AS web
# The build prerenders pages that read from the API, so the API must be reachable
# at build time (deploy.sh starts it first; compose builds this with host networking).
ARG API_URL=http://localhost:4000/api
ARG NEXT_PUBLIC_SITE_URL
ARG S3_PUBLIC_ORIGIN
ARG CONTACT_EMAIL
ARG INTERNAL_SECRET
ENV API_URL=${API_URL} NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} S3_PUBLIC_ORIGIN=${S3_PUBLIC_ORIGIN} CONTACT_EMAIL=${CONTACT_EMAIL}
# INTERNAL_SECRET (a build arg, not kept in the image's env) lets the prerender skip the API rate limits.
RUN INTERNAL_SECRET=${INTERNAL_SECRET} npm run build -w web
ENV NODE_ENV=production
WORKDIR /app/apps/web
EXPOSE 3001
CMD ["npm", "run", "start"]
