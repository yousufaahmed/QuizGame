"""
Game state schemas.

Internal models (GameState, QuestionState, etc.) are stored as JSON in Redis.
Payload models (_CamelModel subclasses) are serialised with by_alias=True
before being emitted over socket.io to the frontend.
"""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


# ── Internal Redis models (snake_case) ────────────────────────────────────────


class QuestionState(BaseModel):
    question: str
    correct_answer: str
    all_answers: list[str]   # shuffled once at game start
    category: str
    difficulty: str


class PlayerGameState(BaseModel):
    user_id: str
    username: str
    avatar: str
    score: int = 0
    streak: int = 0
    max_streak: int = 0
    wrong_count: int = 0
    correct_count: int = 0
    fastest_ms: float | None = None
    is_bot: bool = False
    bot_difficulty: str | None = None


class PlayerRoundAnswer(BaseModel):
    answer: str
    answered_at: float   # unix timestamp — used for speed-rank bonus
    correct: bool = False


class GameState(BaseModel):
    room_code: str
    questions: list[QuestionState]
    current_index: int = 0
    question_start_time: float   # set when each question is emitted
    timer_seconds: int
    player_states: dict[str, PlayerGameState]   # user_id → state
    round_answers: dict[str, PlayerRoundAnswer] = {}  # user_id → answer
    status: str = "question"     # question | reveal | finished
    question_source: str = "seeded"          # passed through for gm_swap
    is_gamemaster_mode: bool = False
    gamemaster_id: str | None = None


# ── Camel-case socket.io payloads (frontend-bound) ────────────────────────────


class _CamelModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
    )


class QuestionPayload(_CamelModel):
    index: int
    total: int
    question: str
    answers: list[str]
    category: str
    difficulty: str
    timer_seconds: int


class LeaderboardEntry(_CamelModel):
    user_id: str
    username: str
    avatar: str
    score: int
    streak: int
    rank: int


class PlayerRoundResult(_CamelModel):
    user_id: str
    answer: str | None
    correct: bool
    score_gained: int
    total_score: int
    streak: int


class RoundEndPayload(_CamelModel):
    question_index: int
    correct_answer: str
    results: list[PlayerRoundResult]
    leaderboard: list[LeaderboardEntry]
    is_last_question: bool
    skipped: bool = False


class FunnyAward(_CamelModel):
    emoji: str
    title: str
    description: str
    recipient: str
    avatar: str


class GameEndPayload(_CamelModel):
    leaderboard: list[LeaderboardEntry]
    winner_id: str | None
    funny_stats: list[FunnyAward]
