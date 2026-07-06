"""
Game-flow socket.io event handlers.

Responsibilities:
  • begin_game()         — called from room.py after host starts the game
  • _emit_question()     — broadcast current question, kick off timer + bot tasks
  • _question_timer()    — asyncio task: count down, auto-reveal on expiry
  • _bot_answer_task()   — asyncio task: simulate bot answering after a delay
  • _complete_round()    — score round, emit round_end, schedule advance
  • _advance()           — asyncio task: wait, then next question or game_end
  • on_submit_answer     — player submits an answer
  • on_gm_skip           — gamemaster skips current question
  • on_gm_swap           — gamemaster swaps current question for a new one
  • on_gm_next           — gamemaster manually advances after reveal
"""

import asyncio
import logging
import random
import uuid

from app.schemas.room import RoomSchema
from app.services.game_service import GameService
from app.services.question_service import fetch_questions, fetch_single_question
from app.sockets import sessions
from app.sockets.manager import sio
from app.utils.redis_client import get_redis

log = logging.getLogger(__name__)

# ── Task registries ───────────────────────────────────────────────────────────

_question_timers: dict[str, asyncio.Task] = {}  # room_code → countdown task
_advance_timers:  dict[str, asyncio.Task] = {}  # room_code → advance task
_bot_tasks:       dict[str, list[asyncio.Task]] = {}  # room_code → bot tasks
# Gamemaster mode: store (is_last) while waiting for gm_next
_gm_pending: dict[str, bool] = {}


def _cancel(registry: dict[str, asyncio.Task], code: str) -> None:
    task = registry.pop(code, None)
    if task and not task.done():
        task.cancel()


def _cancel_bots(room_code: str) -> None:
    tasks = _bot_tasks.pop(room_code, [])
    for t in tasks:
        if not t.done():
            t.cancel()


# ── Public entry point ────────────────────────────────────────────────────────


async def begin_game(room: RoomSchema) -> None:
    """
    Fetch questions from local DB, create GameState, send first question.
    Called as a fire-and-forget asyncio task from room.py.
    """
    try:
        questions_data = await fetch_questions(
            amount=room.settings.question_count,
            category=room.settings.category,
            difficulty=room.settings.difficulty,
            source=room.settings.question_source,
        )
    except Exception as exc:
        await sio.emit(
            "error",
            {"message": f"Could not load questions: {exc}"},
            room=f"room:{room.code}",
        )
        return

    redis = await get_redis()
    svc = GameService(redis)
    state = await svc.create_game(room, questions_data)

    # Tell all clients the game context (needed for gamemaster detection)
    await sio.emit(
        "game_context",
        {
            "isGamemasterMode": state.is_gamemaster_mode,
            "gamemasterId": state.gamemaster_id,
        },
        room=f"room:{room.code}",
    )

    await _emit_question(state)


# ── Question delivery ─────────────────────────────────────────────────────────


async def _emit_question(state) -> None:  # type: ignore[no-untyped-def]
    """Broadcast current question and start countdown + bot tasks."""
    redis = await get_redis()
    svc = GameService(redis)

    await svc.set_question_start_time(state.room_code)
    state = await svc.get_game(state.room_code)
    if not state:
        return

    payload = svc.question_payload(state)
    await sio.emit("question", payload, room=f"room:{state.room_code}")

    # Send correct answer privately to the gamemaster
    if state.is_gamemaster_mode and state.gamemaster_id:
        gm_sid = sessions.sid_for_user(state.gamemaster_id)
        if gm_sid:
            q = state.questions[state.current_index]
            await sio.emit(
                "gm_question",
                {**payload, "correctAnswer": q.correct_answer},
                to=gm_sid,
            )

    _cancel(_question_timers, state.room_code)
    task = asyncio.create_task(
        _question_timer(state.room_code, state.timer_seconds)
    )
    _question_timers[state.room_code] = task

    # Schedule bot answer tasks
    _cancel_bots(state.room_code)
    bot_task_list = []
    for uid, ps in state.player_states.items():
        if ps.is_bot and ps.bot_difficulty:
            t = asyncio.create_task(
                _bot_answer_task(state.room_code, uid, ps.bot_difficulty, state.timer_seconds)
            )
            bot_task_list.append(t)
    if bot_task_list:
        _bot_tasks[state.room_code] = bot_task_list


# ── Countdown timer ───────────────────────────────────────────────────────────


async def _question_timer(room_code: str, seconds: int) -> None:
    try:
        for remaining in range(seconds, -1, -1):
            await sio.emit(
                "timer_update",
                {"timeRemaining": remaining},
                room=f"room:{room_code}",
            )
            if remaining > 0:
                await asyncio.sleep(1)
        await _complete_round(room_code)
    except asyncio.CancelledError:
        pass


# ── Bot answer task ───────────────────────────────────────────────────────────


async def _bot_answer_task(
    room_code: str, bot_id: str, difficulty: str, timer_seconds: int
) -> None:
    if difficulty == "hard":
        delay = random.uniform(1.0, min(timer_seconds * 0.35, 7.0))
        p_correct = 0.85
    elif difficulty == "medium":
        delay = random.uniform(4.0, min(timer_seconds * 0.55, 14.0))
        p_correct = 0.55
    else:
        delay = random.uniform(8.0, min(timer_seconds * 0.80, 22.0))
        p_correct = 0.25

    try:
        await asyncio.sleep(delay)
    except asyncio.CancelledError:
        return

    redis = await get_redis()
    svc = GameService(redis)
    state = await svc.get_game(room_code)
    if not state or state.status != "question":
        return

    q = state.questions[state.current_index]
    if random.random() < p_correct:
        answer = q.correct_answer
    else:
        wrongs = [a for a in q.all_answers if a != q.correct_answer]
        answer = random.choice(wrongs) if wrongs else q.correct_answer

    try:
        state, all_answered = await svc.submit_answer(room_code, bot_id, answer)
    except ValueError:
        return

    await sio.emit("player_answered", {"userId": bot_id}, room=f"room:{room_code}")

    if all_answered:
        _cancel(_question_timers, room_code)
        _cancel_bots(room_code)
        await _complete_round(room_code)


# ── Round completion ──────────────────────────────────────────────────────────


async def _complete_round(room_code: str) -> None:
    """Score the round and broadcast results. Idempotent via GameService guard."""
    _cancel_bots(room_code)

    redis = await get_redis()
    svc = GameService(redis)

    result = await svc.score_round(room_code)
    if result is None:
        return  # already scored

    state, results, leaderboard, correct_answer, is_last = result

    payload = svc.round_end_payload(state, correct_answer, results, leaderboard, is_last)
    await sio.emit("round_end", payload, room=f"room:{room_code}")

    if state.is_gamemaster_mode:
        # Don't auto-advance — wait for gamemaster to emit gm_next
        _gm_pending[room_code] = is_last
        if state.gamemaster_id:
            gm_sid = sessions.sid_for_user(state.gamemaster_id)
            if gm_sid:
                await sio.emit(
                    "gm_awaiting_next",
                    {"isLast": is_last},
                    to=gm_sid,
                )
    else:
        _cancel(_advance_timers, room_code)
        task = asyncio.create_task(_advance(room_code, is_last, delay=5))
        _advance_timers[room_code] = task


async def _advance(room_code: str, is_last: bool, delay: int) -> None:
    try:
        await asyncio.sleep(delay)
    except asyncio.CancelledError:
        return

    redis = await get_redis()
    svc = GameService(redis)

    if is_last:
        state = await svc.get_game(room_code)
        if state:
            winner_id = svc.get_winner_id(state)
            payload = svc.finish_game_payload(state)
            await sio.emit("game_end", payload, room=f"room:{room_code}")
            asyncio.create_task(_save_game_stats(state, winner_id))
        await svc.delete_game(room_code)
    else:
        state = await svc.get_game(room_code)
        if state and state.status == "question":
            await _emit_question(state)


# ── Stats persistence ─────────────────────────────────────────────────────────


async def _save_game_stats(state, winner_id: str | None) -> None:  # type: ignore[no-untyped-def]
    from app.db.session import AsyncSessionLocal
    from app.models.user import User

    try:
        async with AsyncSessionLocal() as db:
            for uid, ps in state.player_states.items():
                if ps.is_bot:
                    continue
                try:
                    user_uuid = uuid.UUID(uid)
                except ValueError:
                    continue

                user = await db.get(User, user_uuid)
                if user is None or user.is_guest:
                    continue

                user.total_games += 1
                if winner_id and uid == winner_id:
                    user.wins += 1
                user.total_correct += ps.correct_count
                user.total_wrong += ps.wrong_count

            await db.commit()
    except Exception:
        log.exception("Failed to save game stats")


# ── submit_answer handler ─────────────────────────────────────────────────────


@sio.on("submit_answer")
async def on_submit_answer(sid: str, data: dict) -> None:
    session = await sio.get_session(sid)
    if not session:
        return

    answer = (data or {}).get("answer", "").strip()
    if not answer:
        return

    redis = await get_redis()
    svc = GameService(redis)

    try:
        state, all_answered = await svc.submit_answer(
            code=(await redis.get(f"user:{session['user_id']}:room") or ""),
            user_id=session["user_id"],
            answer=answer,
        )
    except ValueError:
        return

    await sio.emit("answer_locked", {"answer": answer}, to=sid)
    await sio.emit(
        "player_answered",
        {"userId": session["user_id"]},
        room=f"room:{state.room_code}",
    )

    if all_answered:
        _cancel(_question_timers, state.room_code)
        await _complete_round(state.room_code)


# ── Gamemaster handlers ───────────────────────────────────────────────────────


async def _get_gm_room(sid: str):  # type: ignore[no-untyped-def]
    """Return (session, room_code, state, svc) if the sid belongs to the gamemaster of an active game."""
    session = await sio.get_session(sid)
    if not session:
        return None

    redis = await get_redis()
    room_code_bytes = await redis.get(f"user:{session['user_id']}:room")
    if not room_code_bytes:
        return None
    room_code = room_code_bytes if isinstance(room_code_bytes, str) else room_code_bytes.decode()

    svc = GameService(redis)
    state = await svc.get_game(room_code)
    if not state or not state.is_gamemaster_mode:
        return None
    if state.gamemaster_id != session["user_id"]:
        return None  # caller is not the gamemaster

    return session, room_code, state, svc


async def _skip_round(room_code: str) -> None:
    """Skip the current question — no scoring, no streak penalty."""
    _cancel_bots(room_code)

    redis = await get_redis()
    svc = GameService(redis)

    result = await svc.skip_round(room_code)
    if result is None:
        return

    state, leaderboard, is_last = result
    payload = svc.round_end_payload(state, "", [], leaderboard, is_last, skipped=True)
    await sio.emit("round_end", payload, room=f"room:{room_code}")

    if state.is_gamemaster_mode:
        _gm_pending[room_code] = is_last
        if state.gamemaster_id:
            gm_sid = sessions.sid_for_user(state.gamemaster_id)
            if gm_sid:
                await sio.emit("gm_awaiting_next", {"isLast": is_last}, to=gm_sid)
    else:
        _cancel(_advance_timers, room_code)
        task = asyncio.create_task(_advance(room_code, is_last, delay=5))
        _advance_timers[room_code] = task


@sio.on("gm_skip")
async def on_gm_skip(sid: str, _data=None) -> None:
    """Gamemaster skips the current question — no scoring, streaks preserved."""
    ctx = await _get_gm_room(sid)
    if not ctx:
        return
    _, room_code, _, _ = ctx

    _cancel(_question_timers, room_code)
    _cancel_bots(room_code)
    await _skip_round(room_code)


@sio.on("gm_swap")
async def on_gm_swap(sid: str, _data=None) -> None:
    """Gamemaster swaps the current question for a fresh one from the local bank."""
    ctx = await _get_gm_room(sid)
    if not ctx:
        return
    _, room_code, state, svc = ctx

    exclude = [q.question for q in state.questions]
    new_q = await fetch_single_question(source=state.question_source, exclude_texts=exclude)
    if not new_q:
        await sio.emit("error", {"message": "No replacement question available."}, to=sid)
        return

    updated = await svc.swap_question(room_code, new_q)
    if not updated:
        return

    # Cancel current timer and restart with the new question
    _cancel(_question_timers, room_code)
    _cancel_bots(room_code)
    await _emit_question(updated)


@sio.on("gm_next")
async def on_gm_next(sid: str, _data=None) -> None:
    """Gamemaster manually advances after the reveal phase."""
    ctx = await _get_gm_room(sid)
    if not ctx:
        return
    _, room_code, _, _ = ctx

    is_last = _gm_pending.pop(room_code, None)
    if is_last is None:
        return  # not awaiting a gm_next right now

    _cancel(_advance_timers, room_code)
    task = asyncio.create_task(_advance(room_code, is_last, delay=0))
    _advance_timers[room_code] = task
