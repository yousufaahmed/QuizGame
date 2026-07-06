"""
ORM model registry.

Every model module must be imported here so that:
  1. SQLAlchemy's mapper registry is populated before the engine creates tables.
  2. Alembic's env.py can discover all models via `Base.metadata`.
"""

from app.models.user import User          # noqa: F401
from app.models.question import Question  # noqa: F401
