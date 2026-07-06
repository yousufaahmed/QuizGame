"""Pydantic schemas for authentication requests and responses."""

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from pydantic.alias_generators import to_camel

from app.schemas.user import UserResponse

# Emojis players can choose as their avatar
VALID_AVATARS = [
    "🦁", "🐯", "🦊", "🐺", "🦝", "🦄", "🐉", "🦋",
    "🐼", "🐨", "🦸", "🎮", "🎯", "🚀", "⭐", "🔥",
    "💎", "🎭", "🌟", "🎲", "🧠", "👑",
]


class RegisterRequest(BaseModel):
    email: EmailStr
    username: str = Field(min_length=2, max_length=30)
    password: str = Field(min_length=8, max_length=128)
    avatar: str = "🎮"

    @field_validator("username")
    @classmethod
    def username_no_spaces(cls, v: str) -> str:
        if v != v.strip():
            raise ValueError("Username cannot start or end with spaces")
        return v

    @field_validator("avatar")
    @classmethod
    def avatar_must_be_valid(cls, v: str) -> str:
        if v not in VALID_AVATARS:
            raise ValueError(f"Avatar must be one of: {', '.join(VALID_AVATARS)}")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class GuestRequest(BaseModel):
    username: str = Field(min_length=2, max_length=30)
    avatar: str = "🎮"

    @field_validator("username")
    @classmethod
    def username_no_spaces(cls, v: str) -> str:
        if v != v.strip():
            raise ValueError("Username cannot start or end with spaces")
        return v

    @field_validator("avatar")
    @classmethod
    def avatar_must_be_valid(cls, v: str) -> str:
        if v not in VALID_AVATARS:
            raise ValueError(f"Avatar must be one of: {', '.join(VALID_AVATARS)}")
        return v


class TokenResponse(BaseModel):
    """Serializes to camelCase (accessToken, tokenType) to match the frontend."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    access_token: str
    token_type: str = "bearer"
    user: UserResponse
