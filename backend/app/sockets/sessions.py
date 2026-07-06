"""
In-memory user ↔ SID mapping for the socket.io server.

Kept in a dedicated module to break the circular import that would
arise if connection.py and events/room.py both needed to import each other.

Note: this is per-process state. In a multi-worker deployment, this would
need to move to Redis. Fine for the single-worker dev setup.
"""

# user_id → current socket SID (one socket per user, latest wins)
_user_to_sid: dict[str, str] = {}


def register(user_id: str, sid: str) -> None:
    _user_to_sid[user_id] = sid


def unregister(user_id: str, sid: str | None = None) -> None:
    """Remove the user→SID mapping.

    If *sid* is provided, only removes the entry when the currently stored SID
    matches — this prevents a stale disconnect event from evicting a freshly
    registered SID (e.g., after a page refresh where the new connect fires
    before the old disconnect).
    """
    if sid is None or _user_to_sid.get(user_id) == sid:
        _user_to_sid.pop(user_id, None)


def sid_for_user(user_id: str) -> str | None:
    return _user_to_sid.get(user_id)
