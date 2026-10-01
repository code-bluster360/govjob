#!/bin/bash
set -eo pipefail

# GovJob Disaster Recovery / Restore Script
# Restores MariaDB database and Laravel storage from a backup archive.

ARCHIVE="$1"

if [ -z "${ARCHIVE}" ] || [ ! -f "${ARCHIVE}" ]; then
    echo "Usage: $0 <path-to-govjob_backup_YYYYMMDD_HHMMSS.tar.gz>" >&2
    exit 1
fi

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RESTORE_TEMP="$(mktemp -d -t govjob_restore_XXXXXX)"

cleanup() {
    rm -rf "${RESTORE_TEMP}"
}
trap cleanup EXIT

echo "[$(date -Iseconds)] Starting restore from: ${ARCHIVE}..."

cd "${PROJECT_DIR}"

if [ -f compose.prod.yaml ] && docker compose ps -q app 2>/dev/null | grep -q .; then
    COMPOSE_CMD="docker compose"
else
    COMPOSE_CMD="docker compose -f compose.yaml -f compose.dev.yaml"
fi

# 1. Extract archive
echo "[$(date -Iseconds)] Extracting archive..."
tar -xzf "${ARCHIVE}" -C "${RESTORE_TEMP}"

if [ ! -f "${RESTORE_TEMP}/database.sql" ]; then
    echo "[$(date -Iseconds)] ERROR: database.sql not found in archive!" >&2
    exit 1
fi

# 2. Restore database
echo "[$(date -Iseconds)] Importing MariaDB database..."
${COMPOSE_CMD} exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" "$MARIADB_DATABASE"' < "${RESTORE_TEMP}/database.sql"

# 3. Restore storage assets
if [ -d "${RESTORE_TEMP}/storage/app" ]; then
    echo "[$(date -Iseconds)] Restoring storage assets..."
    mkdir -p "${PROJECT_DIR}/backend/storage/app"
    cp -r "${RESTORE_TEMP}/storage/app/"* "${PROJECT_DIR}/backend/storage/app/"
fi

# 4. Clear application cache
echo "[$(date -Iseconds)] Clearing application caches..."
${COMPOSE_CMD} exec -T app php artisan optimize:clear

echo "[$(date -Iseconds)] Restore completed successfully!"
