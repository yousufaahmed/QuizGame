"""
Socket.io server instance — single source of truth.

This module is imported by main.py to build the ASGI app, and by every
socket event handler module to register callbacks.

Import pattern in event modules:
    from app.sockets.manager import sio

    @sio.on("some_event")
    async def handle_some_event(sid: str, data: dict) -> None:
        ...
"""

import socketio

from app.config.settings import settings

sio: socketio.AsyncServer = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=settings.cors_origins,
    # Enable logging only in development
    logger=settings.DEBUG,
    engineio_logger=False,  # engine.io is very chatty; keep off unless debugging transport
)

# Import handler modules here — importing them registers their @sio.on decorators.
# These imports MUST come after `sio` is defined to avoid circular import.
# Add Phase 4+ event modules below as they are built.
import app.sockets.connection          # noqa: E402, F401
import app.sockets.events.room         # noqa: E402, F401
import app.sockets.events.game         # noqa: E402, F401
import app.sockets.events.chat         # noqa: E402, F401
import app.sockets.events.bot          # noqa: E402, F401
