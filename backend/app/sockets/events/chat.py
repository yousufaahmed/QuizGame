"""
In-game chat and emoji reaction socket.io event handlers.
"""

import time

from app.services.room_service import RoomService
from app.sockets.manager import sio
from app.utils.redis_client import get_redis

_ALLOWED_EMOJIS = {"😂", "🔥", "👏", "💀", "🤔", "😎", "🥶", "😤", "🎉", "😭"}
_last_chat: dict[str, float] = {}  # sid → last message timestamp
_CHAT_COOLDOWN = 1.5  # seconds between text messages
_MAX_MSG_LEN = 100


@sio.on("send_reaction")
async def on_send_reaction(sid: str, data: dict) -> None:
    sess = await sio.get_session(sid)
    if not sess:
        return
    emoji = (data or {}).get("emoji", "")
    if emoji not in _ALLOWED_EMOJIS:
        return

    redis = await get_redis()
    code = await RoomService(redis).get_user_room_code(sess["user_id"])
    if not code:
        return

    await sio.emit(
        "reaction",
        {
            "userId": sess["user_id"],
            "username": sess["username"],
            "avatar": sess["avatar"],
            "emoji": emoji,
        },
        room=f"room:{code}",
    )


@sio.on("send_chat")
async def on_send_chat(sid: str, data: dict) -> None:
    sess = await sio.get_session(sid)
    if not sess:
        return

    now = time.time()
    if now - _last_chat.get(sid, 0) < _CHAT_COOLDOWN:
        return
    _last_chat[sid] = now

    message = str((data or {}).get("message", "")).strip()[:_MAX_MSG_LEN]
    if not message:
        return

    redis = await get_redis()
    code = await RoomService(redis).get_user_room_code(sess["user_id"])
    if not code:
        return

    await sio.emit(
        "chat_message",
        {
            "userId": sess["user_id"],
            "username": sess["username"],
            "avatar": sess["avatar"],
            "message": message,
        },
        room=f"room:{code}",
    )
