#!/usr/bin/env bash
# Build and (re)start the production stack. Run on the server from the repo root:
#   bash deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")"

compose() { docker compose -f docker-compose.prod.yml "$@"; }

[ -f .env ] || { echo "deploy/.env is missing (copy env.production.example)"; exit 1; }

# 1. Database + API first: the web build prerenders pages from the API.
compose up -d --build --wait db api

# 2. Build the site against the running API, then start everything.
compose build web
compose up -d --wait

# 3. Clean up old images so the disk doesn't fill.
docker image prune -f >/dev/null

compose ps
echo "Deployed. Check https://$(grep '^DOMAIN=' .env | cut -d= -f2)"
