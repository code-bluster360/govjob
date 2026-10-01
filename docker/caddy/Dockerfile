# syntax=docker/dockerfile:1
# Production web image: builds the React SPA and serves it with Caddy.
# Build context is the repository root (see compose.prod.yaml).

FROM node:24-alpine AS spa
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json* frontend/.npmrc ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY frontend/ ./
RUN npm run build

FROM caddy:2-alpine
COPY docker/caddy/Caddyfile /etc/caddy/Caddyfile
COPY --from=spa /app/dist /srv/frontend
