"""Pydantic schema for user responses (outbound only)."""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class UserResponse(BaseModel):
    """
    Serializes to camelCase JSON (isGuest, createdAt) to match the frontend
    TypeScript User interface. FastAPI's jsonable_encoder calls model_dump with
    by_alias=True, so alias_generator=to_camel takes effect automatically.
    populate_by_name lets Pydantic read is_guest/created_at from SQLAlchemy
    attributes by field name during model_validate().
    """

    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )

    id: uuid.UUID
    username: str
    email: str | None
    avatar: str
    is_guest: bool
    created_at: datetime
    wins: int = 0
    total_games: int = 0
    total_correct: int = 0
    total_wrong: int = 0


class ProfileUpdateRequest(BaseModel):
    username: str | None = Field(None, min_length=2, max_length=30)
    avatar: str | None = Field(None, max_length=10)
