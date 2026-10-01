# syntax=docker/dockerfile:1
# Build context is the repository root (see compose.yaml).

# ---- base: PHP-FPM 8.4 with the extensions Laravel and GovJob need ----
FROM php:8.4-fpm-alpine AS base
COPY --from=mlocati/php-extension-installer:2 /usr/bin/install-php-extensions /usr/local/bin/
RUN install-php-extensions pdo_mysql gd intl zip bcmath exif opcache pcntl
COPY docker/php/php.ini /usr/local/etc/php/conf.d/zz-govjob.ini
WORKDIR /var/www/html

# ---- dev: source is bind-mounted; compose runs it as the host UID/GID ----
FROM base AS dev
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
ENV HOME=/tmp COMPOSER_HOME=/tmp/composer
CMD ["php-fpm"]

# ---- vendor: install production dependencies (composer stays out of the final image) ----
FROM base AS vendor
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY backend/composer.json backend/composer.lock* ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --no-progress
COPY backend/ ./
RUN composer dump-autoload --optimize --no-dev --no-interaction

# ---- prod: code and optimized vendor baked in, runs as www-data ----
FROM base AS prod
COPY docker/php/opcache-prod.ini /usr/local/etc/php/conf.d/zz-opcache-prod.ini
COPY docker/php/entrypoint.sh /usr/local/bin/govjob-entrypoint
COPY --from=vendor --chown=www-data:www-data /var/www/html /var/www/html
RUN chmod +x /usr/local/bin/govjob-entrypoint
USER www-data
ENTRYPOINT ["govjob-entrypoint"]
CMD ["php-fpm"]
