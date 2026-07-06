"""
User ORM model.

Covers both registered accounts and guests:
  - Registered: email + hashed_password set, is_guest=False
  - Guest:       email/hashed_password are NULL,  is_guest=True

Uses SQLAlchemy 2.0 `Uuid` type which maps to:
  - PostgreSQL → native UUID column
  - SQLite     → VARCHAR(36)  (used in tests)
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Integer, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    # Null for guests; unique constraint only enforced on non-null rows in Postgres
    email: Mapped[str | None] = mapped_column(
        String(255), unique=True, nullable=True, index=True
    )
    username: Mapped[str] = mapped_column(String(50), nullable=False)
    hashed_password: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # Single emoji or symbol that represents the player in-game
    avatar: Mapped[str] = mapped_column(String(10), nullable=False, default="🎮")
    is_guest: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
    # Game statistics — persisted for registered (non-guest) users only
    wins: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_games: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_correct: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_wrong: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
