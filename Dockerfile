# Web client: install workspace deps, build @space-fighter/core + @space-fighter/web, serve static assets with nginx.
FROM node:20-bookworm-slim AS build

WORKDIR /app

COPY src/ ./

RUN npm ci
RUN npm run build:core
RUN npm run build:web

FROM nginx:1.27-alpine AS runtime

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/packages/web/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
