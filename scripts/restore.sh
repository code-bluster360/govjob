#!/usr/bin/env bash
# Restore a GovJob backup made by scripts/backup.sh. This REPLACES the current
# database and the whole storage folder (uploads and payment screenshots).
#
# Usage: ./scripts/restore.sh backups/govjob_backup_YYYYMMDD_HHMMSS.tar.gz
#        FORCE=1 ./scripts/restore.sh <archive>   (skip the confirmation prompt)
set -euo pipefail

ARCHIVE="${1:-}"
if [ -z "${ARCHIVE}" ] || [ ! -f "${ARCHIVE}" ]; then
    echo "Usage: $0 backups/govjob_backup_YYYYMMDD_HHMMSS.tar.gz" >&2
    exit 1
fi
ARCHIVE="$(cd "$(dirname "${ARCHIVE}")" && pwd)/$(basename "${ARCHIVE}")"

source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

WORK_DIR="$(mktemp -d)"
trap 'rm -rf "${WORK_DIR}"' EXIT

log "Extracting ${ARCHIVE}..."
tar -xzf "${ARCHIVE}" -C "${WORK_DIR}"
[ -s "${WORK_DIR}/database.sql" ] || fail "database.sql is missing from the archive."

if [ "${FORCE:-}" != "1" ]; then
    echo "This replaces the current database and all uploads (${COMPOSE_FILE})."
    read -r -p "Type 'restore' to continue: " answer
    [ "${answer}" = "restore" ] || fail "Cancelled."
fi

log "Importing the database..."
docker compose exec -T db sh -c 'exec mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" "$MARIADB_DATABASE"' \
    < "${WORK_DIR}/database.sql"

restore_storage() {
    docker compose exec -T app sh -c 'rm -rf /var/www/html/storage/app && tar -xzf - -C /var/www/html/storage'
}

if [ -f "${WORK_DIR}/storage.tar.gz" ]; then
    log "Restoring storage..."
    restore_storage < "${WORK_DIR}/storage.tar.gz"
elif [ -d "${WORK_DIR}/storage/app" ]; then
    # Archives from the first backup script kept storage/app as a plain folder
    log "Restoring storage (older archive format)..."
    tar -czf - -C "${WORK_DIR}/storage" app | restore_storage
else
    log "No storage in this archive; uploads were left as they are."
fi

log "Clearing the application cache..."
docker compose exec -T app php artisan cache:clear --no-interaction > /dev/null

log "Restore complete."
