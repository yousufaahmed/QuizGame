"""
Room lifecycle socket.io event handlers.

Event name constants mirror frontend/src/sockets/events.ts exactly.
"""

import time
import uuid

from app.services.room_service import RoomError, RoomNotFoundError, RoomService
from app.sockets import sessions
from app.sockets.manager import sio
from app.utils.redis_client import get_redis

# ── Helpers ───────────────────────────────────────────────────────────────────


async def _session(sid: str) -> dict | None:
    return await sio.get_session(sid)


async def _emit_error(sid: str, message: str) -> None:
    await sio.emit("error", {"message": message}, to=sid)


async def _sync_room(room, skip_sid: str | None = None) -> None:
    """Broadcast the full room state to every player in the socket.io channel."""
    redis = await get_redis()
    svc = RoomService(redis)
    await sio.emit(
        "room_state",
        {"room": svc.room_payload(room)},
        room=f"room:{room.code}",
        skip_sid=skip_sid,
    )


# ── create_room ───────────────────────────────────────────────────────────────


@sio.on("create_room")
async def on_create_room(sid: str, data: dict) -> None:
    sess = await _session(sid)
    if not sess:
        await _emit_error(sid, "Not authenticated")
        return

    redis = await get_redis()
    svc = RoomService(redis)

    settings_override = (data or {}).get("settings") or {}

    room = await svc.create_room(
        user_id=sess["user_id"],
        username=sess["username"],
        avatar=sess["avatar"],
        settings_override=settings_override,
    )

    await sio.enter_room(sid, f"room:{room.code}")
    await sio.emit(
        "room_created",
        {"room": svc.room_payload(room)},
        to=sid,
    )


# ── join_room ─────────────────────────────────────────────────────────────────


@sio.on("join_room")
async def on_join_room(sid: str, data: dict) -> None:
    sess = await _session(sid)
    if not sess:
        await _emit_error(sid, "Not authenticated")
        return

    code = ((data or {}).get("code") or "").upper().strip()
    if len(code) != 6:  # noqa: PLR2004
        await _emit_error(sid, "Invalid room code")
        return

    redis = await get_redis()
    svc = RoomService(redis)

    try:
        room = await svc.join_room(
            code=code,
            user_id=sess["user_id"],
            username=sess["username"],
            avatar=sess["avatar"],
            is_guest=sess["is_guest"],
        )
    except (RoomNotFoundError, RoomError) as exc:
        await _emit_error(sid, str(exc))
        return

    await sio.enter_room(sid, f"room:{room.code}")

    # Tell the joiner the full state (used for navigation in the frontend)
    await sio.emit(
        "room_joined",
        {"room": svc.room_payload(room)},
        to=sid,
    )

    # Sync full state to everyone already in the room (including the joiner, via the channel)
    await _sync_room(room)


# ── leave_room ────────────────────────────────────────────────────────────────


@sio.on("leave_room")
async def on_leave_room(sid: str, _data: dict | None = None) -> None:
    sess = await _session(sid)
    if not sess:
        return

    await _handle_leave(sid, sess["user_id"], sess.get("username", "Someone"))


async def _handle_leave(sid: str, user_id: str, username: str = "Someone") -> None:
    redis = await get_redis()
    svc = RoomService(redis)

    code = await svc.get_user_room_code(user_id)
    if not code:
        return

    await sio.leave_room(sid, f"room:{code}")

    room = await svc.leave_room(code, user_id)

    if room is None:
        # Room was deleted (last player left) — also remove any game state
        await redis.delete(f"game:{code}")
        return

    # System message visible to everyone remaining in the room
    await sio.emit(
        "chat_message",
        {
            "id": str(uuid.uuid4()),
            "userId": "system",
            "username": username,
            "avatar": "🚪",
            "message": f"{username} left the game",
            "type": "system",
            "timestamp": int(time.time() * 1000),
        },
        room=f"room:{code}",
    )

    # Notify remaining players
    await sio.emit(
        "player_left",
        {"userId": user_id, "newHostId": room.host_id},
        room=f"room:{code}",
    )
    await _sync_room(room)


async def handle_disconnect(sid: str, session: dict) -> None:
    """Called from connection.py on socket disconnect."""
    await _handle_leave(sid, session["user_id"], session.get("username", "Someone"))


# ── player_ready ──────────────────────────────────────────────────────────────


@sio.on("player_ready")
async def on_player_ready(sid: str, _data: dict | None = None) -> None:
    sess = await _session(sid)
    if not sess:
        return

    redis = await get_redis()
    svc = RoomService(redis)

    code = await svc.get_user_room_code(sess["user_id"])
    if not code:
        await _emit_error(sid, "You are not in a room")
        return

    try:
        room = await svc.toggle_ready(code, sess["user_id"])
    except RoomNotFoundError as exc:
        await _emit_error(sid, str(exc))
        return

    await _sync_room(room)


# ── update_settings ───────────────────────────────────────────────────────────


@sio.on("update_settings")
async def on_update_settings(sid: str, data: dict) -> None:
    sess = await _session(sid)
    if not sess:
        return

    redis = await get_redis()
    svc = RoomService(redis)

    code = await svc.get_user_room_code(sess["user_id"])
    if not code:
        await _emit_error(sid, "You are not in a room")
        return

    updates = (data or {}).get("settings") or {}

    try:
        room = await svc.update_settings(code, sess["user_id"], updates)
    except (RoomNotFoundError, RoomError) as exc:
        await _emit_error(sid, str(exc))
        return

    await sio.emit(
        "settings_updated",
        {"settings": room.settings.model_dump(by_alias=True, mode="json")},
        room=f"room:{code}",
    )
    await _sync_room(room)


# ── kick_player ───────────────────────────────────────────────────────────────


@sio.on("kick_player")
async def on_kick_player(sid: str, data: dict) -> None:
    sess = await _session(sid)
    if not sess:
        return

    target_id = (data or {}).get("userId")
    if not target_id:
        await _emit_error(sid, "No target userId provided")
        return

    redis = await get_redis()
    svc = RoomService(redis)

    code = await svc.get_user_room_code(sess["user_id"])
    if not code:
        await _emit_error(sid, "You are not in a room")
        return

    try:
        room = await svc.kick_player(code, sess["user_id"], target_id)
    except (RoomNotFoundError, RoomError) as exc:
        await _emit_error(sid, str(exc))
        return

    # Tell the kicked player directly, then remove them from the socket.io room
    target_sid = sessions.sid_for_user(target_id)
    if target_sid:
        await sio.emit("player_kicked", {}, to=target_sid)
        await sio.leave_room(target_sid, f"room:{code}")

    await _sync_room(room)


# ── start_game ────────────────────────────────────────────────────────────────


@sio.on("start_game")
async def on_start_game(sid: str, _data: dict | None = None) -> None:
    sess = await _session(sid)
    if not sess:
        return

    redis = await get_redis()
    svc = RoomService(redis)

    code = await svc.get_user_room_code(sess["user_id"])
    if not code:
        await _emit_error(sid, "You are not in a room")
        return

    try:
        room = await svc.start_game(code, sess["user_id"])
    except (RoomNotFoundError, RoomError) as exc:
        await _emit_error(sid, str(exc))
        return

    await _sync_room(room)

    # Signal clients to navigate to the game screen
    await sio.emit(
        "game_starting",
        {"roomCode": code},
        room=f"room:{code}",
    )

    # Fetch questions and begin the game in the background so the event
    # handler returns immediately (OTDB fetch takes ~500 ms–2 s)
    import asyncio
    from app.sockets.events.game import begin_game
    asyncio.create_task(begin_game(room))
