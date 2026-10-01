#!/usr/bin/env bash
# GovJob backup: the MariaDB database plus Laravel storage (course banners,
# teacher photos, syllabi and private payment screenshots) in one timestamped
# archive under backups/. Keeps the last RETENTION_DAYS days (default 14).
#
# Storage is read through the app container because in production it lives in a
# Docker volume, not in backend/storage on the host.
#
# Usage: ./scripts/backup.sh          (cron on the server: see DEPLOYMENT.md)
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

BACKUP_DIR="${BACKUP_DIR:-${PROJECT_DIR}/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
ARCHIVE="${BACKUP_DIR}/govjob_backup_$(date +%Y%m%d_%H%M%S).tar.gz"
WORK_DIR="$(mktemp -d)"
trap 'rm -rf "${WORK_DIR}"' EXIT

mkdir -p "${BACKUP_DIR}"
log "Backing up GovJob (${COMPOSE_FILE})..."

log "Dumping the database..."
docker compose exec -T db sh -c \
    'exec mariadb-dump -uroot -p"$MARIADB_ROOT_PASSWORD" --single-transaction --quick --routines --triggers "$MARIADB_DATABASE"' \
    > "${WORK_DIR}/database.sql"
[ -s "${WORK_DIR}/database.sql" ] || fail "The database dump is empty."

log "Archiving storage (uploads and payment screenshots)..."
docker compose exec -T app tar -czf - -C /var/www/html/storage app > "${WORK_DIR}/storage.tar.gz"
[ -s "${WORK_DIR}/storage.tar.gz" ] || fail "The storage archive is empty."

tar -czf "${ARCHIVE}" -C "${WORK_DIR}" database.sql storage.tar.gz
# Contains personal data and payment screenshots
chmod 600 "${ARCHIVE}"

find "${BACKUP_DIR}" -name 'govjob_backup_*.tar.gz' -type f -mtime "+${RETENTION_DAYS}" -delete

log "Backup complete: ${ARCHIVE} ($(du -h "${ARCHIVE}" | cut -f1))"
