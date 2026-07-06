# ─────────────────────────────────────────────────────────────────────────────
# Multi-stage Dockerfile
#   development  → dev server with HMR (source mounted by docker-compose)
#   builder      → production Vite build
#   production   → nginx serving the static bundle
# ─────────────────────────────────────────────────────────────────────────────

FROM node:20-alpine AS development

WORKDIR /app

COPY package*.json ./
# npm install (not ci) because no package-lock.json exists yet on first build.
# After the first run the lockfile is generated inside the container volume.
RUN npm install

# Source is volume-mounted at runtime
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# ── Production build ──────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Build-time env vars injected via Docker build args
ARG VITE_API_URL=http://localhost:8000
ARG VITE_WS_URL=http://localhost:8000
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_WS_URL=$VITE_WS_URL

RUN npm run build

# ── Production server ─────────────────────────────────────────────────────────
FROM nginx:1.25-alpine AS production

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
