"""Question ORM model — stores both seeded trivia and user-created custom questions."""

import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, JSON, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Question(Base):
    __tablename__ = "questions"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    correct_answer: Mapped[str] = mapped_column(String(500), nullable=False)
    # List of exactly 3 wrong answer strings stored as JSON
    wrong_answers: Mapped[list] = mapped_column(JSON, nullable=False)
    category: Mapped[str] = mapped_column(
        String(100), nullable=False, default="General Knowledge"
    )
    difficulty: Mapped[str] = mapped_column(
        String(10), nullable=False, default="medium"  # easy | medium | hard
    )
    # 'seeded' = pre-loaded trivia  |  'custom' = created by a user
    source: Mapped[str] = mapped_column(String(20), nullable=False, default="custom")
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
