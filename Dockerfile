# Builds the whole app: the Angular frontend and the NestJS API in one image.
# The build context is the folder that holds both repositories:
#   plc-playground/
#     backend/    (this repository)
#     frontend/
# docker-compose.yml sets this up; by hand: docker build -f backend/Dockerfile ..

# ---------- frontend ----------
FROM node:24-alpine AS frontend
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---------- backend ----------
FROM node:24-alpine AS backend
WORKDIR /src
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build && npm prune --omit=dev

# ---------- runtime ----------
FROM node:24-alpine
# Port the API listens on. docker-compose.yml passes PORT from .env; the
# container's PORT environment variable, if set, must match it.
ARG PORT=3000
ENV NODE_ENV=production \
    PORT=${PORT}
WORKDIR /app
COPY --from=backend /src/package.json ./
COPY --from=backend /src/node_modules ./node_modules
COPY --from=backend /src/dist ./dist
COPY --from=frontend /src/dist/plc-playground/browser ./public
USER node
EXPOSE ${PORT}
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" || exit 1
CMD ["node", "dist/main.js"]
