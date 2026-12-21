#!/usr/bin/env bash
set -euo pipefail

# Automated Contabo VPS deploy script for branch `main`
# Usage: bash deploy/deploy.sh [branch]

BRANCH="${1:-main}"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCK_FILE="/tmp/cambodia-school-deploy.lock"
API_HEALTH_URL="${API_HEALTH_URL:-http://127.0.0.1:5000/api/v1/health}"
WEB_HEALTH_URL="${WEB_HEALTH_URL:-http://127.0.0.1:3000/}"

# Ensure node/pnpm/pm2 are in PATH for non-interactive SSH sessions
export PATH="$HOME/.local/share/pnpm:$HOME/.nvm/versions/node/$(ls -1 "$HOME/.nvm/versions/node" 2>/dev/null | tail -n1)/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

log() {
  echo "[$(date -u '+%Y-%m-%dT%H:%M:%SZ')] $*"
}

check_health() {
  local name="$1"
  local url="$2"
  local retries="${3:-20}"
  local delay="${4:-2}"

  for ((i = 1; i <= retries; i++)); do
    if curl -fsS --max-time 5 "$url" >/dev/null 2>&1; then
      log "OK: $name responded at $url (attempt $i/$retries)"
      return 0
    fi
    sleep "$delay"
  done

  log "ERROR: $name failed health check at $url after $retries attempts"
  return 1
}

# Prevent overlapping deployments
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  log "ERROR: Another deployment is already in progress ($LOCK_FILE)"
  exit 1
fi

cd "$APP_DIR"
mkdir -p "$APP_DIR/logs"

PREV_COMMIT="$(git rev-parse HEAD)"
log "Starting deploy in $APP_DIR (branch: $BRANCH, current commit: ${PREV_COMMIT:0:8})"

rollback() {
  local exit_code=$?
  log "Deploy failed (exit $exit_code). Rolling back to ${PREV_COMMIT:0:8}..."
  git reset --hard "$PREV_COMMIT" || true
  pnpm install --frozen-lockfile || true
  if [[ -f "$APP_DIR/apps/web/.env.local" ]]; then
    set -a
    # shellcheck disable=SC1091
    source "$APP_DIR/apps/web/.env.local"
    set +a
  fi
  pnpm run build:web || true
  pm2 startOrReload "$APP_DIR/ecosystem.config.cjs" --update-env || true
  pm2 save || true
  log "Recent PM2 error logs:"
  pm2 logs --nostream --lines 30 || true
  exit "$exit_code"
}

trap rollback ERR

log "Fetching origin/$BRANCH..."
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git reset --hard "origin/$BRANCH"

NEW_COMMIT="$(git rev-parse HEAD)"
log "Checked out commit ${NEW_COMMIT:0:8}"

log "Installing dependencies with pnpm..."
pnpm install --frozen-lockfile

if [[ -f "$APP_DIR/apps/web/.env.local" ]]; then
  log "Loading apps/web/.env.local for Next.js build..."
  set -a
  # shellcheck disable=SC1091
  source "$APP_DIR/apps/web/.env.local"
  set +a
else
  log "WARNING: apps/web/.env.local not found; NEXT_PUBLIC_* vars may be missing during build."
fi

log "Building Next.js web application..."
pnpm run build:web

log "Reloading PM2 processes..."
pm2 startOrReload "$APP_DIR/ecosystem.config.cjs" --update-env
pm2 save

log "Running local health checks..."
check_health "API" "$API_HEALTH_URL" 25 2
check_health "Web" "$WEB_HEALTH_URL" 25 2

# Clear rollback trap once live health checks pass
trap - ERR

# Optional Cloudflare cache purge (if credentials are provided in environment)
if [[ -n "${CLOUDFLARE_ZONE_ID:-}" && -n "${CLOUDFLARE_API_TOKEN:-}" ]]; then
  log "Purging Cloudflare cache for zone $CLOUDFLARE_ZONE_ID..."
  curl -fsS -X POST "https://api.cloudflare.com/client/v4/zones/${CLOUDFLARE_ZONE_ID}/purge_cache" \
    -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
    -H "Content-Type: application/json" \
    --data '{"purge_everything":true}' >/dev/null \
    && log "Cloudflare cache purged successfully." \
    || log "WARNING: Cloudflare cache purge failed (deploy itself succeeded)."
fi

log "Deploy succeeded! (${PREV_COMMIT:0:8} -> ${NEW_COMMIT:0:8})"
pm2 status
