"""
Generates unique 6-character room codes.

Excludes visually confusing characters (0, O, I, 1) so codes are easy
to read aloud and type on mobile.
"""

import random

from app.config.settings import settings

_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def _random_code() -> str:
    return "".join(random.choices(_CHARSET, k=settings.ROOM_CODE_LENGTH))


async def generate_unique_room_code(redis, max_attempts: int = 10) -> str:
    for _ in range(max_attempts):
        code = _random_code()
        if not await redis.exists(f"room:{code}"):
            return code
    raise RuntimeError("Could not generate a unique room code")
