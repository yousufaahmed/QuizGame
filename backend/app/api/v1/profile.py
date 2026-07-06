"""User profile endpoints."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.auth.jwt import decode_access_token
from app.models.user import User
from app.schemas.user import ProfileUpdateRequest, UserResponse

router = APIRouter(prefix="/profile", tags=["profile"])

_bearer = HTTPBearer(auto_error=True)


@router.get("", response_model=UserResponse)
async def get_profile(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@router.patch("", response_model=UserResponse)
async def update_profile(
    data: ProfileUpdateRequest,
    credentials: HTTPAuthorizationCredentials = Depends(_bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Update username and/or avatar. Uses a single DB session to avoid stale-state issues."""
    try:
        user_id = decode_access_token(credentials.credentials)
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    user = await db.get(User, uuid.UUID(user_id))
    if user is None or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    if data.username is not None:
        user.username = data.username.strip()
    if data.avatar is not None:
        user.avatar = data.avatar

    await db.commit()
    await db.refresh(user)
    return user
