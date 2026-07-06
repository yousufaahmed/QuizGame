"""Bot player socket.io event handlers (add_bot / remove_bot)."""

import uuid
from datetime import datetime, timezone

from app.schemas.room import PlayerSchema
from app.services.room_service import RoomService
from app.sockets.manager import sio
from app.utils.redis_client import get_redis

_BOT_PROFILES = {
    "easy":   {"name": "EasyBot",  "avatar": "🤖"},
    "medium": {"name": "MedBot",   "avatar": "🦾"},
    "hard":   {"name": "HardBot",  "avatar": "💀"},
}


@sio.on("add_bot")
async def on_add_bot(sid: str, data: dict) -> None:
    sess = await sio.get_session(sid)
    if not sess:
        return

    difficulty = (data or {}).get("difficulty", "medium")
    if difficulty not in _BOT_PROFILES:
        await sio.emit("error", {"message": "Invalid bot difficulty"}, to=sid)
        return

    redis = await get_redis()
    svc = RoomService(redis)

    code = await svc.get_user_room_code(sess["user_id"])
    if not code:
        await sio.emit("error", {"message": "You are not in a room"}, to=sid)
        return

    room = await svc._get(code)
    if not room:
        await sio.emit("error", {"message": "Room not found"}, to=sid)
        return
    if room.host_id != sess["user_id"]:
        await sio.emit("error", {"message": "Only the host can add bots"}, to=sid)
        return
    if any(p.is_bot for p in room.players):
        await sio.emit("error", {"message": "Only one bot per room is allowed"}, to=sid)
        return
    if len(room.players) >= room.settings.max_players:
        await sio.emit("error", {"message": "Room is full"}, to=sid)
        return

    profile = _BOT_PROFILES[difficulty]
    bot_id = f"bot_{uuid.uuid4().hex[:8]}"
    bot = PlayerSchema(
        id=bot_id,
        username=profile["name"],
        avatar=profile["avatar"],
        is_host=False,
        is_ready=True,
        is_bot=True,
        bot_difficulty=difficulty,
        joined_at=datetime.now(timezone.utc),
    )
    room.players.append(bot)
    await svc._save(room)

    await sio.emit(
        "room_state",
        {"room": svc.room_payload(room)},
        room=f"room:{code}",
    )


@sio.on("remove_bot")
async def on_remove_bot(sid: str, _data: dict | None = None) -> None:
    sess = await sio.get_session(sid)
    if not sess:
        return

    redis = await get_redis()
    svc = RoomService(redis)

    code = await svc.get_user_room_code(sess["user_id"])
    if not code:
        return

    room = await svc._get(code)
    if not room or room.host_id != sess["user_id"]:
        return

    original_count = len(room.players)
    room.players = [p for p in room.players if not p.is_bot]
    if len(room.players) == original_count:
        return  # Nothing to remove

    await svc._save(room)
    await sio.emit(
        "room_state",
        {"room": svc.room_payload(room)},
        room=f"room:{code}",
    )
