# Builds the NestJS API. The Angular frontend is not part of this image: it is
# built separately and served as static files by the web server (nginx), which
# forwards /api to this container.

# ---------- build ----------
FROM node:24-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . ./
RUN npm run build && npm prune --omit=dev

# ---------- runtime ----------
FROM node:24-alpine
# Port the API listens on. docker-compose.yml passes PORT from .env; the
# container's PORT environment variable, if set, must match it.
ARG PORT=3000
ENV NODE_ENV=production \
    PORT=${PORT}
WORKDIR /app
COPY --from=build /src/package.json ./
COPY --from=build /src/node_modules ./node_modules
COPY --from=build /src/dist ./dist
USER node
EXPOSE ${PORT}
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" || exit 1
CMD ["node", "dist/main.js"]
