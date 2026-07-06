"""
Question bank endpoints.

GET  /questions          — list all questions (with optional filters)
POST /questions          — create a custom question (auth required)
DELETE /questions/{id}   — delete own custom question (auth required)
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.question import Question
from app.models.user import User
from app.schemas.question import QuestionCreate, QuestionResponse

router = APIRouter(prefix="/questions", tags=["questions"])


@router.get("", response_model=list[QuestionResponse])
async def list_questions(
    source: str | None = Query(None),       # seeded | custom | None = all
    category: str | None = Query(None),
    difficulty: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
) -> list[Question]:
    query = select(Question).order_by(Question.category, Question.difficulty, Question.created_at)
    if source:
        query = query.where(Question.source == source)
    if category:
        query = query.where(Question.category == category)
    if difficulty:
        query = query.where(Question.difficulty == difficulty)
    result = await db.execute(query)
    return list(result.scalars().all())


@router.post("", response_model=QuestionResponse, status_code=status.HTTP_201_CREATED)
async def create_question(
    data: QuestionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Question:
    if current_user.is_guest:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Guests cannot create questions",
        )
    q = Question(
        question_text=data.question_text,
        correct_answer=data.correct_answer,
        wrong_answers=data.wrong_answers,
        category=data.category,
        difficulty=data.difficulty,
        source="custom",
        created_by=current_user.id,
    )
    db.add(q)
    await db.commit()
    await db.refresh(q)
    return q


@router.delete("/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_question(
    question_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    q = await db.get(Question, question_id)
    if q is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
    if q.source == "seeded":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seeded questions cannot be deleted",
        )
    if q.created_by != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your question")
    await db.delete(q)
    await db.commit()
