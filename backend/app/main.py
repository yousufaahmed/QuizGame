"""
Application entry point.

Architecture note
─────────────────
uvicorn runs the *outer* `app` (a socketio.ASGIApp), which:
  1. Intercepts socket.io upgrade requests and dispatches them to `sio`.
  2. Forwards all other HTTP traffic to `fastapi_app`.

The FastAPI lifespan context manager still fires correctly because
socketio.ASGIApp delegates the ASGI lifespan scope to the inner app.

Module import order matters:
  sockets.manager  → creates `sio` instance (no other imports needed yet)
  main             → imports `sio`, wraps FastAPI with it
  Phase 3+         → socket event modules register handlers by importing `sio`
"""

from contextlib import asynccontextmanager
from typing import AsyncGenerator

import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import auth, health, profile, questions
from app.config.settings import settings
from app.db.session import engine
from app.sockets.manager import sio
from app.utils.redis_client import close_redis, init_redis


# ── Lifespan ──────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(application: FastAPI) -> AsyncGenerator[None, None]:
    # ── Startup ──────────────────────────────────────────────────────────────
    await init_redis()
    yield
    # ── Shutdown ─────────────────────────────────────────────────────────────
    await close_redis()
    await engine.dispose()


# ── FastAPI application ───────────────────────────────────────────────────────

fastapi_app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Multiplayer trivia game API",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

fastapi_app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
fastapi_app.include_router(health.router, prefix="/api/v1")
fastapi_app.include_router(auth.router, prefix="/api/v1")
fastapi_app.include_router(profile.router, prefix="/api/v1")
fastapi_app.include_router(questions.router, prefix="/api/v1")

# ── ASGI app (socket.io wraps FastAPI) ────────────────────────────────────────
# This is what uvicorn actually runs.
app = socketio.ASGIApp(
    sio,
    other_asgi_app=fastapi_app,
)
