# Shared by the GovJob scripts (source it; don't run it).
#
# Moves to the project root and picks the Docker Compose files: COMPOSE_FILE from
# the shell or from .env wins, otherwise production (the scripts mostly run on the
# server). The dev Makefile targets pass compose.yaml:compose.dev.yaml explicitly.

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${PROJECT_DIR}"

if [ -z "${COMPOSE_FILE:-}" ] && [ -f .env ]; then
    COMPOSE_FILE="$(sed -n 's/^COMPOSE_FILE=//p' .env | tail -n 1)"
fi
export COMPOSE_FILE="${COMPOSE_FILE:-compose.yaml:compose.prod.yaml}"

log() { echo "[$(date -Iseconds)] $*"; }
fail() { echo "[$(date -Iseconds)] ERROR: $*" >&2; exit 1; }
