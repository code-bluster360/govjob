#!/bin/bash
set -eo pipefail

# GovJob Automated Backup Script
# Creates a timestamped tarball containing MariaDB SQL dump and Laravel storage (uploads & private files).
# Enforces a 14-day retention policy.

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="${PROJECT_DIR}/backups"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
ARCHIVE_NAME="govjob_backup_${TIMESTAMP}.tar.gz"
TEMP_DIR="${BACKUP_DIR}/temp_${TIMESTAMP}"

mkdir -p "${BACKUP_DIR}"
mkdir -p "${TEMP_DIR}"

echo "[$(date -Iseconds)] Starting GovJob backup..."

cd "${PROJECT_DIR}"

# Determine docker compose file arguments (dev or prod)
if [ -f compose.prod.yaml ] && docker compose ps -q app 2>/dev/null | grep -q .; then
    COMPOSE_CMD="docker compose"
else
    COMPOSE_CMD="docker compose -f compose.yaml -f compose.dev.yaml"
fi

# 1. Dump MariaDB database
echo "[$(date -Iseconds)] Dumping MariaDB database..."
${COMPOSE_CMD} exec -T db sh -c 'mariadb-dump -uroot -p"$MARIADB_ROOT_PASSWORD" --single-transaction --quick "$MARIADB_DATABASE"' > "${TEMP_DIR}/database.sql"

if [ ! -s "${TEMP_DIR}/database.sql" ]; then
    echo "[$(date -Iseconds)] ERROR: Database dump is empty or failed!" >&2
    rm -rf "${TEMP_DIR}"
    exit 1
fi

# 2. Copy storage directories (public uploads and private screenshots)
echo "[$(date -Iseconds)] Archiving storage directory..."
mkdir -p "${TEMP_DIR}/storage"
if [ -d "${PROJECT_DIR}/backend/storage/app" ]; then
    cp -r "${PROJECT_DIR}/backend/storage/app" "${TEMP_DIR}/storage/"
fi

# 3. Create compressed tarball
echo "[$(date -Iseconds)] Compressing backup archive: ${ARCHIVE_NAME}..."
tar -czf "${BACKUP_DIR}/${ARCHIVE_NAME}" -C "${TEMP_DIR}" database.sql storage

# 4. Clean up temporary directory
rm -rf "${TEMP_DIR}"

# 5. Enforce 14-day retention
echo "[$(date -Iseconds)] Applying 14-day retention policy..."
find "${BACKUP_DIR}" -name "govjob_backup_*.tar.gz" -type f -mtime +14 -exec rm -f {} +

BACKUP_SIZE="$(du -h "${BACKUP_DIR}/${ARCHIVE_NAME}" | cut -f1)"
echo "[$(date -Iseconds)] Backup complete: ${BACKUP_DIR}/${ARCHIVE_NAME} (${BACKUP_SIZE})"
