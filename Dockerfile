# syntax=docker/dockerfile:1

# Needs no npm token: @feral-auth/vue-components comes from vendor/, and every other package is
# public. Once it comes from npm, the build needs a token, as venerable-chronicle-app's does
# (FUTURE_WORK.md)

FROM node:lts-alpine AS build-stage

WORKDIR /app

COPY package*.json ./
COPY vendor ./vendor

# Install exactly what package-lock.json names, as npm ci does locally
RUN npm ci

COPY . .

RUN npm run build

# production stage: nginx as a non-root user (uid 101), listening on 8080, so
# the server publishes this container's 8080 rather than 80
FROM nginxinc/nginx-unprivileged:stable-alpine AS production-stage

COPY --from=build-stage /app/dist /usr/share/nginx/html/apps/vigorous-clockwork

COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 8080

# Reports whether nginx is serving the app; it restarts nothing by itself.
# The app lives under /apps/vigorous-clockwork/, so that's the path that
# answers 200
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
    CMD wget -q --spider http://127.0.0.1:8080/apps/vigorous-clockwork/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
