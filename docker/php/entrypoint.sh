#!/bin/sh
# Production entrypoint: cache config/routes/views/events using the runtime
# environment, then hand over to the container command (php-fpm, queue:work, ...).
# Migrations are run explicitly at deploy time, never on container start.
set -e

php artisan optimize --no-interaction

exec "$@"
