#!/bin/sh
# Production entrypoint: cache config/routes/views/events using the runtime
# environment, then hand over to the container command (php-fpm, queue:work, ...).
# Migrations are run explicitly at deploy time, never on container start.
set -e

if [ -z "${APP_KEY:-}" ]; then
    echo "APP_KEY is not set in backend/.env. Run 'make prod-env' on the server (see DEPLOYMENT.md)." >&2
    exit 1
fi

php artisan optimize --no-interaction

exec "$@"
