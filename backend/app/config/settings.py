"""
Application settings loaded from environment variables.

Uses Pydantic v2 BaseSettings — each field maps directly to an env var.
A singleton `settings` object is exported for use throughout the app.
"""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",  # ignore unknown env vars
    )

    # ── Application ────────────────────────────────────────────────────────────
    APP_NAME: str = "QuizGame"
    ENVIRONMENT: str = "development"

    @property
    def DEBUG(self) -> bool:  # noqa: N802
        return self.ENVIRONMENT == "development"

    # ── Database ───────────────────────────────────────────────────────────────
    DATABASE_URL: str

    # ── Redis ──────────────────────────────────────────────────────────────────
    REDIS_URL: str = "redis://localhost:6379/0"

    # ── JWT / Auth ─────────────────────────────────────────────────────────────
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    # Registered users: 24-hour tokens; guests also get 24 hours
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    GUEST_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    # ── CORS ───────────────────────────────────────────────────────────────────
    FRONTEND_URL: str = "http://localhost:5173"
    # Keep as str — pydantic-settings v2 JSON-decodes list fields before validators
    # run, which crashes on an empty string. Parse manually in cors_origins instead.
    # Accepts: empty string, comma-separated, or JSON array, e.g. '["https://a.com"]'
    ALLOWED_ORIGINS: str = ""

    @property
    def cors_origins(self) -> list[str]:
        """All origins that CORS and socket.io should accept."""
        import json

        origins: set[str] = {self.FRONTEND_URL}
        raw = self.ALLOWED_ORIGINS.strip()
        if raw:
            if raw.startswith("["):
                origins.update(json.loads(raw))
            else:
                origins.update(o.strip() for o in raw.split(",") if o.strip())
        return list(origins)

    # ── Game defaults ──────────────────────────────────────────────────────────
    DEFAULT_QUESTION_COUNT: int = 10
    DEFAULT_TIMER_SECONDS: int = 30
    MIN_PLAYERS: int = 2
    DEFAULT_MAX_PLAYERS: int = 6
    HARD_MAX_PLAYERS: int = 50       # absolute ceiling regardless of host setting
    ROOM_CODE_LENGTH: int = 6
    ROOM_IDLE_EXPIRE_SECONDS: int = 1800     # 30 min idle lobby
    ROOM_POST_GAME_EXPIRE_SECONDS: int = 300  # 5 min after game ends (for rematch)
    RECONNECT_TIMEOUT_SECONDS: int = 30

    # ── Scoring constants ──────────────────────────────────────────────────────
    SCORE_BASE_CORRECT: int = 1000
    SCORE_SPEED_RANK_BONUSES: list[int] = [300, 200, 100]  # 1st, 2nd, 3rd
    # Streak multipliers indexed by streak length (index 0 = streak of 0/1)
    SCORE_STREAK_MULTIPLIERS: list[float] = [1.0, 1.0, 1.1, 1.25, 1.25, 1.5]


@lru_cache
def get_settings() -> Settings:
    return Settings()


# Module-level singleton — import this everywhere
settings: Settings = get_settings()
