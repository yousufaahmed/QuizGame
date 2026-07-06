"""
JWT creation and verification.

Tokens encode the user's UUID as the "sub" (subject) claim.
All token lifetimes are configured via Settings.
"""

from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt

from app.config.settings import settings

_CREDENTIALS_ERROR_MSG = "Could not validate credentials"


def create_access_token(user_id: str, expires_delta: timedelta | None = None) -> str:
    """Return a signed JWT for the given user ID."""
    if expires_delta is None:
        expires_delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    expire = datetime.now(timezone.utc) + expires_delta
    payload = {"sub": user_id, "exp": expire}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> str:
    """
    Decode and verify a JWT. Returns the user ID (sub claim).
    Raises jose.JWTError on any verification failure (expired, malformed, etc.).
    """
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    user_id: str | None = payload.get("sub")
    if user_id is None:
        raise JWTError("Token has no subject claim")
    return user_id
