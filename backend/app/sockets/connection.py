"""
Socket.io connect / disconnect handlers.

On connect  → validate JWT, load user, persist session data, register SID.
On disconnect → clean up SID mapping, leave any active room.
"""

import uuid

from jose import JWTError

from app.auth.jwt import decode_access_token
from app.db.session import AsyncSessionLocal
from app.models.user import User
from app.sockets import sessions
from app.sockets.manager import sio


@sio.event
async def connect(sid: str, environ: dict, auth: dict | None = None) -> bool | None:
    token = (auth or {}).get("token")
    if not token:
        return False

    try:
        user_id = decode_access_token(token)
    except JWTError:
        return False

    async with AsyncSessionLocal() as db:
        user = await db.get(User, uuid.UUID(user_id))

    if not user or not user.is_active:
        return False

    # Evict any stale SID for this user (e.g., duplicate tab)
    old_sid = sessions.sid_for_user(str(user.id))
    if old_sid and old_sid != sid:
        sessions.unregister(str(user.id))

    sessions.register(str(user.id), sid)

    # Store user data in the socket session for fast retrieval in event handlers
    await sio.save_session(
        sid,
        {
            "user_id": str(user.id),
            "username": user.username,
            "avatar": user.avatar,
            "is_guest": user.is_guest,
        },
    )


@sio.event
async def disconnect(sid: str) -> None:
    session = await sio.get_session(sid)
    if not session:
        return

    user_id = session["user_id"]
    sessions.unregister(user_id, sid)

    # Gracefully leave any room the user was in
    from app.sockets.events.room import handle_disconnect  # late import avoids circular dep
    await handle_disconnect(sid, session)
