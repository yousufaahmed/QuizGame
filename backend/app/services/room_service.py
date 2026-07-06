"""
Room lifecycle service backed by Redis.

All active room state lives here. PostgreSQL is NOT used in Phase 3 —
it will store completed game history in Phase 4+.

Redis key layout:
  room:{CODE}          → JSON-encoded RoomSchema (TTL = ROOM_IDLE_EXPIRE_SECONDS)
  user:{uid}:room      → room code (TTL mirrors the room key)
"""

import uuid
from datetime import datetime, timezone

from redis.asyncio import Redis

from app.config.settings import settings
from app.schemas.room import GameSettingsSchema, PlayerSchema, RoomSchema
from app.utils.room_codes import generate_unique_room_code

_EXPIRE = settings.ROOM_IDLE_EXPIRE_SECONDS


class RoomNotFoundError(Exception):
    pass


class RoomError(Exception):
    pass


class RoomService:
    def __init__(self, redis: Redis) -> None:  # type: ignore[type-arg]
        self.redis = redis

    # ── Internal helpers ──────────────────────────────────────────────────────

    async def _get(self, code: str) -> RoomSchema | None:
        data = await self.redis.get(f"room:{code}")
        return RoomSchema.model_validate_json(data) if data else None

    async def _save(self, room: RoomSchema) -> None:
        room.updated_at = datetime.now(timezone.utc)
        pipe = self.redis.pipeline()
        pipe.set(f"room:{room.code}", room.model_dump_json(), ex=_EXPIRE)
        # Also extend TTL on all user → room keys for players currently in the room
        for player in room.players:
            pipe.expire(f"user:{player.id}:room", _EXPIRE)
        await pipe.execute()

    def _room_data(self, room: RoomSchema) -> dict:
        """Camel-case dict ready to send to the frontend."""
        return room.model_dump(by_alias=True, mode="json")

    # ── Public API ────────────────────────────────────────────────────────────

    async def create_room(
        self,
        user_id: str,
        username: str,
        avatar: str,
        settings_override: dict | None = None,
    ) -> RoomSchema:
        code = await generate_unique_room_code(self.redis)
        now = datetime.now(timezone.utc)

        game_settings = GameSettingsSchema(**(settings_override or {}))

        host = PlayerSchema(
            id=user_id,
            username=username,
            avatar=avatar,
            is_host=True,
            is_ready=True,  # host is implicitly always ready
            joined_at=now,
        )

        room = RoomSchema(
            id=str(uuid.uuid4()),
            code=code,
            host_id=user_id,
            status="waiting",
            settings=game_settings,
            players=[host],
            created_at=now,
            updated_at=now,
        )

        await self._save(room)
        await self.redis.set(f"user:{user_id}:room", code, ex=_EXPIRE)
        return room

    async def join_room(
        self,
        code: str,
        user_id: str,
        username: str,
        avatar: str,
        is_guest: bool,
    ) -> RoomSchema:
        room = await self._get(code)
        if not room:
            raise RoomNotFoundError(f"Room {code} not found")

        if room.status != "waiting":
            raise RoomError("Game already in progress")

        if not room.settings.allow_guests and is_guest:
            raise RoomError("This room does not allow guests")

        # Idempotent check BEFORE capacity: re-joining an existing slot is always allowed
        if any(p.id == user_id for p in room.players):
            return room

        if len(room.players) >= room.settings.max_players:
            raise RoomError("Room is full")

        player = PlayerSchema(
            id=user_id,
            username=username,
            avatar=avatar,
            is_host=False,
            is_ready=False,
            joined_at=datetime.now(timezone.utc),
        )
        room.players.append(player)

        await self._save(room)
        await self.redis.set(f"user:{user_id}:room", code, ex=_EXPIRE)
        return room

    async def leave_room(self, code: str, user_id: str) -> RoomSchema | None:
        """Remove player; returns updated room or None if room was deleted."""
        room = await self._get(code)
        if not room:
            return None

        room.players = [p for p in room.players if p.id != user_id]
        await self.redis.delete(f"user:{user_id}:room")

        # Delete room if no human players remain (bots alone can't keep a room alive)
        human_players = [p for p in room.players if not p.is_bot]
        if not human_players:
            await self.redis.delete(f"room:{code}")
            return None

        # Migrate host if the host left (only promote a human player)
        if room.host_id == user_id:
            new_host = min(human_players, key=lambda p: p.joined_at)
            new_host.is_host = True
            room.host_id = new_host.id

        await self._save(room)
        return room

    async def toggle_ready(self, code: str, user_id: str) -> RoomSchema:
        room = await self._get(code)
        if not room:
            raise RoomNotFoundError(f"Room {code} not found")

        for player in room.players:
            if player.id == user_id and not player.is_host:
                player.is_ready = not player.is_ready
                break

        await self._save(room)
        return room

    async def update_settings(
        self, code: str, user_id: str, updates: dict
    ) -> RoomSchema:
        room = await self._get(code)
        if not room:
            raise RoomNotFoundError(f"Room {code} not found")
        if room.host_id != user_id:
            raise RoomError("Only the host can change settings")

        # model_validate accepts camelCase aliases (from frontend) as well as
        # snake_case field names, so partial updates like {questionCount: 15} work.
        try:
            update_model = GameSettingsSchema.model_validate(updates)
        except Exception as exc:
            raise RoomError(f"Invalid settings: {exc}") from exc

        current = room.settings.model_dump()
        for field_name in update_model.model_fields_set:
            current[field_name] = getattr(update_model, field_name)
        room.settings = GameSettingsSchema(**current)

        await self._save(room)
        return room

    async def kick_player(
        self, code: str, host_id: str, target_id: str
    ) -> RoomSchema:
        room = await self._get(code)
        if not room:
            raise RoomNotFoundError(f"Room {code} not found")
        if room.host_id != host_id:
            raise RoomError("Only the host can kick players")
        if host_id == target_id:
            raise RoomError("Host cannot kick themselves")

        room.players = [p for p in room.players if p.id != target_id]
        await self.redis.delete(f"user:{target_id}:room")
        await self._save(room)
        return room

    async def start_game(self, code: str, user_id: str) -> RoomSchema:
        room = await self._get(code)
        if not room:
            raise RoomNotFoundError(f"Room {code} not found")
        if room.host_id != user_id:
            raise RoomError("Only the host can start the game")
        if len(room.players) < settings.MIN_PLAYERS:
            raise RoomError(f"Need at least {settings.MIN_PLAYERS} players to start")

        room.status = "starting"
        await self._save(room)
        return room

    async def get_user_room_code(self, user_id: str) -> str | None:
        return await self.redis.get(f"user:{user_id}:room")

    def room_payload(self, room: RoomSchema) -> dict:
        return self._room_data(room)
