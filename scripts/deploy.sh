#!/usr/bin/env bash
# Deploy or update GovJob on the production server (see DEPLOYMENT.md):
# pull the latest code, build the images, run migrations, restart, health check.
#
# Usage: ./scripts/deploy.sh             normal update (git pull --ff-only first)
#        ./scripts/deploy.sh --no-pull   deploy the code already on disk
set -euo pipefail
export COMPOSE_FILE="compose.yaml:compose.prod.yaml"
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

env_value() { sed -n "s/^$1=//p" "$2" | tail -n 1 | tr -d '"'; }

# Refuse to deploy a half-configured server
[ -f .env ] || fail "Missing .env. Run: make prod-env"
[ -f backend/.env ] || fail "Missing backend/.env. Run: make prod-env"
[[ "$(env_value APP_KEY backend/.env)" == base64:* ]] || fail "APP_KEY is empty in backend/.env. Run: make prod-env"
[ "$(env_value APP_ENV backend/.env)" = "production" ] || fail "Set APP_ENV=production in backend/.env."
[ "$(env_value APP_DEBUG backend/.env)" = "false" ] || fail "Set APP_DEBUG=false in backend/.env."
DOMAIN="$(env_value DOMAIN .env)"
[ -n "${DOMAIN}" ] && [ "${DOMAIN}" != "localhost" ] || fail "Set DOMAIN in .env to your real domain."
[ "$(env_value SMS_DRIVER backend/.env)" != "bypass" ] || log "WARNING: SMS_DRIVER=bypass accepts any OTP. Use bulksmsbd for real students."

if [ "${1:-}" != "--no-pull" ]; then
    log "Pulling the latest code..."
    git pull --ff-only
fi

log "Building images (this can take a few minutes)..."
docker compose build --pull

# Migrate with the new image while the old containers keep serving
log "Running database migrations..."
docker compose run --rm --no-TTY app php artisan migrate --force --no-interaction

log "Starting the new containers..."
docker compose up -d --remove-orphans

log "Waiting for https://${DOMAIN}/up ..."
for attempt in $(seq 1 30); do
    # --resolve hits this server even before DNS propagates; -k allows the
    # first minute while Caddy is still obtaining the certificate
    if curl -fsSk --max-time 5 --resolve "${DOMAIN}:443:127.0.0.1" "https://${DOMAIN}/up" > /dev/null; then
        log "Healthy."
        docker image prune -f > /dev/null
        log "Deploy complete: https://${DOMAIN}"
        exit 0
    fi
    sleep 2
done

fail "Health check failed. Inspect the logs with: make prod-logs"
