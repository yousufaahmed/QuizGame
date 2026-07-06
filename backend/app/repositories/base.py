"""
Generic async repository providing common CRUD helpers.

All model-specific repositories extend this class and add their own
query methods. Using a repository pattern keeps SQL out of services.
"""

import uuid
from typing import Any, Generic, TypeVar

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.base import Base

ModelT = TypeVar("ModelT", bound=Base)


class BaseRepository(Generic[ModelT]):
    def __init__(self, model: type[ModelT], db: AsyncSession) -> None:
        self.model = model
        self.db = db

    async def get_by_id(self, id: uuid.UUID | str) -> ModelT | None:
        """Fetch a single row by primary key, or None."""
        return await self.db.get(self.model, id)

    async def save(self, obj: ModelT) -> ModelT:
        """Persist a new or updated model instance (flush only, no commit)."""
        self.db.add(obj)
        await self.db.flush()
        await self.db.refresh(obj)
        return obj

    async def delete(self, obj: ModelT) -> None:
        await self.db.delete(obj)
        await self.db.flush()
