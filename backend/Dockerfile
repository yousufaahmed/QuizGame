# ─────────────────────────────────────────────────────────────────────────────
# Multi-stage Dockerfile
#   development  → used by docker-compose (hot reload via volume mount)
#   production   → lean image for Fly.io / Render
# ─────────────────────────────────────────────────────────────────────────────

# ── Shared base ──────────────────────────────────────────────────────────────
FROM python:3.11-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# System deps required by asyncpg and passlib/bcrypt
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# ── Development ───────────────────────────────────────────────────────────────
FROM base AS development

COPY requirements.txt requirements-dev.txt ./
RUN pip install -r requirements.txt -r requirements-dev.txt

# Source is mounted at runtime; no COPY needed here
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]

# ── Production build ──────────────────────────────────────────────────────────
FROM base AS production

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

# 4 workers; adjust based on host CPU count
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "4"]
