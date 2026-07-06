"""
FastAPI dependency functions shared across all route modules.
"""

import uuid
from collections.abc import AsyncGenerator

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.jwt import decode_access_token
from app.db.session import AsyncSessionLocal
from app.models.user import User
from app.utils.redis_client import get_redis

# Extracts the Bearer token from the Authorization header.
# auto_error=True means FastAPI returns 403 automatically if the header is missing.
_bearer = HTTPBearer(auto_error=True)
_optional_bearer = HTTPBearer(auto_error=False)


# ── Database ──────────────────────────────────────────────────────────────────

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# ── Redis ─────────────────────────────────────────────────────────────────────

async def get_redis_client(
    redis: Redis = Depends(get_redis),  # type: ignore[type-arg]
) -> Redis:  # type: ignore[type-arg]
    return redis


# ── Auth helpers ──────────────────────────────────────────────────────────────

_UNAUTHORIZED = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "Bearer"},
)


async def _user_from_token(token: str, db: AsyncSession) -> User:
    """Decode JWT and load the user from the database."""
    try:
        user_id = decode_access_token(token)
    except JWTError:
        raise _UNAUTHORIZED

    user = await db.get(User, uuid.UUID(user_id))
    if user is None or not user.is_active:
        raise _UNAUTHORIZED
    return user


# ── Public dependencies ───────────────────────────────────────────────────────

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Require a valid JWT. Raises 401 if missing or invalid."""
    return await _user_from_token(credentials.credentials, db)


async def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_optional_bearer),
    db: AsyncSession = Depends(get_db),
) -> User | None:
    """Return the user if a valid JWT is present, otherwise None."""
    if credentials is None:
        return None
    try:
        return await _user_from_token(credentials.credentials, db)
    except HTTPException:
        return None
