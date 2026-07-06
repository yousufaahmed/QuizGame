"""
Pydantic schemas for room, player, and game settings.

Storage path  (Redis):  model_dump_json()        → snake_case JSON
Frontend path (socket): model_dump(by_alias=True, mode='json') → camelCase JSON
"""

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class GameSettingsSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    question_count: int = Field(default=10, ge=1, le=20)
    timer_seconds: int = Field(default=30, ge=10, le=60)
    category: str | None = None          # category name string, e.g. "History"
    difficulty: str | None = None
    max_players: int = Field(default=6, ge=2, le=50)
    allow_guests: bool = True
    question_source: str = "seeded"      # seeded | custom | mixed
    gamemaster_mode: bool = False        # host plays as gamemaster, not as a player


class PlayerSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: str               # user UUID — serves as the player's unique identifier
    username: str
    avatar: str
    is_host: bool = False
    is_ready: bool = False
    score: int = 0
    streak: int = 0
    is_connected: bool = True
    is_bot: bool = False
    bot_difficulty: str | None = None
    joined_at: datetime   # internal ordering field; sent to frontend but not displayed


class RoomSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: str
    code: str
    host_id: str
    status: str = "waiting"   # waiting | starting | in_progress | finished
    settings: GameSettingsSchema
    players: list[PlayerSchema]
    created_at: datetime
    updated_at: datetime
