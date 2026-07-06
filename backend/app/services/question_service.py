"""
Local question service — fetches from the PostgreSQL question bank.

No external API calls. The game runs fully offline once the DB is seeded.
"""

import random

from sqlalchemy import func, select


async def fetch_questions(
    amount: int = 10,
    category: str | None = None,
    difficulty: str | None = None,
    source: str = "seeded",  # seeded | custom | mixed
) -> list[dict]:
    """
    Return `amount` shuffled question dicts ready for QuestionState(**q).
    Falls back to a broader pool if there aren't enough matching questions.
    """
    from app.db.session import AsyncSessionLocal
    from app.models.question import Question

    async def _query(db, cat, diff, src):
        q = select(Question)
        if src == "custom":
            q = q.where(Question.source == "custom")
        elif src == "seeded":
            q = q.where(Question.source == "seeded")
        if cat:
            q = q.where(Question.category == cat)
        if diff:
            q = q.where(Question.difficulty == diff)
        q = q.order_by(func.random()).limit(amount)
        result = await db.execute(q)
        return result.scalars().all()

    async with AsyncSessionLocal() as db:
        questions = await _query(db, category, difficulty, source)

        # Not enough? Drop difficulty filter
        if len(questions) < amount and difficulty:
            questions = await _query(db, category, None, source)

        # Still not enough? Drop category filter too
        if len(questions) < amount and category:
            questions = await _query(db, None, None, source)

        # Still not enough? Ignore source restriction — but NEVER for custom-only games
        # (custom source must stay isolated; the frontend caps the count beforehand)
        if len(questions) < amount and source != "custom":
            q = select(Question).order_by(func.random()).limit(amount)
            result = await db.execute(q)
            questions = result.scalars().all()

    if not questions:
        raise RuntimeError("No questions found in the local question bank.")

    return [_to_dict(q) for q in questions]


async def fetch_single_question(
    source: str = "seeded",
    exclude_texts: list[str] | None = None,
) -> dict | None:
    """Fetch one random question, optionally excluding questions already in a game."""
    from app.db.session import AsyncSessionLocal
    from app.models.question import Question

    async with AsyncSessionLocal() as db:
        q = select(Question)
        if source == "custom":
            q = q.where(Question.source == "custom")
        elif source == "seeded":
            q = q.where(Question.source == "seeded")
        if exclude_texts:
            q = q.where(Question.question_text.notin_(exclude_texts))
        q = q.order_by(func.random()).limit(1)
        result = await db.execute(q)
        question = result.scalars().first()

    return _to_dict(question) if question else None


def _to_dict(q) -> dict:  # type: ignore[no-untyped-def]
    answers = [q.correct_answer] + list(q.wrong_answers)
    random.shuffle(answers)
    return {
        "question": q.question_text,
        "correct_answer": q.correct_answer,
        "all_answers": answers,
        "category": q.category,
        "difficulty": q.difficulty,
    }
