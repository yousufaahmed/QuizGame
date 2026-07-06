"""
Authentication business logic.

The service layer sits between API routes and the repository.
It owns all auth decisions: duplicate detection, credential verification,
token generation, and guest creation.
"""

import uuid
from datetime import timedelta

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.jwt import create_access_token
from app.auth.password import hash_password, verify_password
from app.config.settings import settings
from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.auth import GuestRequest, LoginRequest, RegisterRequest, TokenResponse
from app.schemas.user import UserResponse


class AuthService:
    def __init__(self, db: AsyncSession) -> None:
        self.repo = UserRepository(db)
        self.db = db

    async def register(self, data: RegisterRequest) -> TokenResponse:
        email = data.email.lower()

        if await self.repo.get_by_email(email):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with that email already exists",
            )

        user = User(
            email=email,
            username=data.username,
            hashed_password=hash_password(data.password),
            avatar=data.avatar,
            is_guest=False,
        )
        user = await self.repo.save(user)
        await self.db.commit()

        token = create_access_token(str(user.id))
        return TokenResponse(
            access_token=token,
            user=UserResponse.model_validate(user),
        )

    async def login(self, data: LoginRequest) -> TokenResponse:
        user = await self.repo.get_by_email(data.email.lower())

        # Deliberately vague error — never reveal whether the email exists
        invalid = HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

        if not user or not user.hashed_password:
            raise invalid
        if not verify_password(data.password, user.hashed_password):
            raise invalid
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is disabled",
            )

        token = create_access_token(str(user.id))
        return TokenResponse(
            access_token=token,
            user=UserResponse.model_validate(user),
        )

    async def create_guest(self, data: GuestRequest) -> TokenResponse:
        user = User(
            username=data.username,
            avatar=data.avatar,
            is_guest=True,
        )
        user = await self.repo.save(user)
        await self.db.commit()

        token = create_access_token(
            str(user.id),
            expires_delta=timedelta(minutes=settings.GUEST_TOKEN_EXPIRE_MINUTES),
        )
        return TokenResponse(
            access_token=token,
            user=UserResponse.model_validate(user),
        )
