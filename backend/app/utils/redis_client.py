"""
Async Redis connection pool.

Call `init_redis()` on startup and `close_redis()` on shutdown (both wired
into the FastAPI lifespan in main.py).

Anywhere else in the app, inject via:
    redis: Redis = Depends(get_redis)
or call `get_redis()` directly in non-route code (e.g., socket.io handlers).
"""

from redis.asyncio import ConnectionPool, Redis

from app.config.settings import settings

_pool: ConnectionPool | None = None
_client: Redis | None = None  # type: ignore[type-arg]


async def init_redis() -> None:
    """Create the connection pool and client. Called once on app startup."""
    global _pool, _client
    _pool = ConnectionPool.from_url(
        settings.REDIS_URL,
        decode_responses=True,  # return str, not bytes
        max_connections=50,
    )
    _client = Redis(connection_pool=_pool)


async def close_redis() -> None:
    """Drain the pool and close the client. Called once on app shutdown."""
    global _pool, _client
    if _client:
        await _client.aclose()
    if _pool:
        await _pool.aclose()
    _client = None
    _pool = None


async def get_redis() -> Redis:  # type: ignore[type-arg]
    """
    Return the shared Redis client.
    Raises RuntimeError if called before init_redis().
    """
    if _client is None:
        raise RuntimeError("Redis client not initialised — call init_redis() first.")
    return _client
