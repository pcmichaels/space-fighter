# syntax=docker/dockerfile:1
# Web client: install workspace deps, build @space-fighter/core + @space-fighter/web, serve static assets with nginx.
FROM node:20-bookworm-slim AS build

WORKDIR /app

COPY src/ ./

# Transient ECONNRESET / registry blips: npm fetch retries + outer shell retries; cache mount speeds rebuilds (BuildKit).
RUN --mount=type=cache,target=/root/.npm \
    npm config set fetch-retries 8 && \
    npm config set fetch-retry-mintimeout 15000 && \
    npm config set fetch-retry-maxtimeout 180000 && \
    npm config set fetch-timeout 300000 && \
    sh -c 'for i in 1 2 3 4 5; do npm ci && exit 0; echo "npm ci failed (attempt $i/5), retrying in 25s..."; sleep 25; done; exit 1'
RUN npm run build:core
RUN npm run build:web

FROM nginx:1.27-alpine AS runtime

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/packages/web/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
