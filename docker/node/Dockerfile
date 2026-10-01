# Development-only Vite server. The frontend source is bind-mounted at /app and
# compose runs this container as the host UID/GID.
FROM node:24-alpine
WORKDIR /app
ENV HOME=/tmp \
    NPM_CONFIG_CACHE=/tmp/.npm \
    NPM_CONFIG_UPDATE_NOTIFIER=false
EXPOSE 5173
# Install dependencies on first start, then run the dev server.
CMD ["sh", "-c", "[ -d node_modules ] || npm install; exec npm run dev -- --host 0.0.0.0 --port 5173 --strictPort"]
