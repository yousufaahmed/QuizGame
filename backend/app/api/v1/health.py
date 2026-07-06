"""
Health-check endpoints.

GET /api/v1/health  — confirms db and redis are reachable.
Used by Docker healthchecks and load-balancer probes.
"""

from fastapi import APIRouter, Depends
from redis.asyncio import Redis
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db, get_redis_client

router = APIRouter(tags=["health"])


@router.get("/health", summary="System health check")
async def health_check(
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis_client),  # type: ignore[type-arg]
) -> dict[str, str]:
    # ── Database probe ───────────────────────────────────────────────────────
    try:
        await db.execute(text("SELECT 1"))
        db_status = "ok"
    except Exception as exc:
        db_status = f"error: {exc}"

    # ── Redis probe ──────────────────────────────────────────────────────────
    try:
        await redis.ping()
        redis_status = "ok"
    except Exception as exc:
        redis_status = f"error: {exc}"

    overall = "ok" if db_status == "ok" and redis_status == "ok" else "degraded"
    return {"status": overall, "database": db_status, "redis": redis_status}
