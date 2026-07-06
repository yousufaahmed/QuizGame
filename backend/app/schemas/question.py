"""Pydantic schemas for the question bank."""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel

_camel_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

VALID_DIFFICULTIES = {"easy", "medium", "hard"}
VALID_CATEGORIES = {
    "General Knowledge", "Science & Nature", "History",
    "Geography", "Sports", "Entertainment", "Technology",
}


class QuestionCreate(BaseModel):
    model_config = _camel_config

    question_text: str = Field(min_length=10, max_length=500)
    correct_answer: str = Field(min_length=1, max_length=200)
    wrong_answers: list[str] = Field(min_length=3, max_length=3)
    category: str = "General Knowledge"
    difficulty: str = "medium"

    @field_validator("difficulty")
    @classmethod
    def valid_difficulty(cls, v: str) -> str:
        if v not in VALID_DIFFICULTIES:
            raise ValueError(f"difficulty must be one of {VALID_DIFFICULTIES}")
        return v

    @field_validator("category")
    @classmethod
    def valid_category(cls, v: str) -> str:
        if v not in VALID_CATEGORIES:
            raise ValueError(f"category must be one of {VALID_CATEGORIES}")
        return v

    @field_validator("wrong_answers")
    @classmethod
    def three_distinct_wrong(cls, v: list[str]) -> list[str]:
        if len(v) != 3:
            raise ValueError("Exactly 3 wrong answers required")
        if len(set(v)) != 3:
            raise ValueError("Wrong answers must be distinct")
        return v


class QuestionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, alias_generator=to_camel, populate_by_name=True)

    id: uuid.UUID
    question_text: str
    correct_answer: str
    wrong_answers: list[str]
    category: str
    difficulty: str
    source: str
    created_by: uuid.UUID | None
    created_at: datetime
