#!/usr/bin/env bash
# Create the production .env files on the server from the *.production.example
# templates: your domain, random database passwords and a fresh Laravel APP_KEY.
# Existing files are never overwritten.
#
# Usage: ./scripts/prod-env.sh [domain]     (or: make prod-env)
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

command -v openssl > /dev/null || fail "openssl is required."

DOMAIN="${1:-}"
if [ -z "${DOMAIN}" ]; then
    read -r -p "Your domain (e.g. govjob.com.bd): " DOMAIN
fi
[[ "${DOMAIN}" =~ ^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]] || fail "\"${DOMAIN}\" is not a valid domain name."

if [ -f .env ]; then
    log ".env already exists; left unchanged."
else
    cp .env.production.example .env
    sed -i \
        -e "s|^DOMAIN=.*|DOMAIN=${DOMAIN}|" \
        -e "s|^DB_PASSWORD=.*|DB_PASSWORD=$(openssl rand -hex 24)|" \
        -e "s|^DB_ROOT_PASSWORD=.*|DB_ROOT_PASSWORD=$(openssl rand -hex 24)|" \
        .env
    chmod 600 .env
    log "Created .env (domain ${DOMAIN}, random database passwords)."
fi

if [ -f backend/.env ]; then
    log "backend/.env already exists; left unchanged."
else
    cp backend/.env.production.example backend/.env
    sed -i \
        -e "s|^APP_URL=.*|APP_URL=https://${DOMAIN}|" \
        -e "s|^APP_KEY=.*|APP_KEY=base64:$(openssl rand -base64 32)|" \
        backend/.env
    chmod 600 backend/.env
    log "Created backend/.env (APP_URL https://${DOMAIN}, new APP_KEY)."
fi

cat <<'NEXT'

Next, edit backend/.env and fill in:
  ADMIN_MOBILE, ADMIN_PASSWORD      first admin account (change the password after logging in)
  BULKSMSBD_API_KEY                 and BULKSMSBD_SENDER_ID, for OTP SMS
Then run: make deploy && make prod-seed
NEXT
