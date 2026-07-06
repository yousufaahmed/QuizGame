"""
Game state service backed by Redis.

Key layout:
  game:{CODE}  → JSON-encoded GameState  (TTL = 2 h)

Scoring formula per correct answer (all values are multiples of 50):
  base          = 1 000
  time_bonus    = round(time_fraction * 5) * 100   → 0 / 100 / … / 500
  speed_bonus   = 200 / 100 / 50 for 1st / 2nd / 3rd correct answerer
  streak_bonus  = (streak - 1) * 100, capped at 500
  round_score   = base + time_bonus + speed_bonus + streak_bonus
"""

import time

from redis.asyncio import Redis

from app.schemas.game import (
    FunnyAward,
    GameEndPayload,
    GameState,
    LeaderboardEntry,
    PlayerGameState,
    PlayerRoundAnswer,
    PlayerRoundResult,
    QuestionPayload,
    QuestionState,
    RoundEndPayload,
)
from app.schemas.room import RoomSchema

_GAME_EXPIRE = 7200  # 2 hours

SPEED_BONUSES = [200, 100, 50]
SCORE_BASE = 1_000
TIME_BONUS_STEPS = 5    # 5 steps of 100 → max 500
STREAK_BONUS_PER_LEVEL = 100
STREAK_BONUS_MAX = 500


class GameService:
    def __init__(self, redis: Redis) -> None:  # type: ignore[type-arg]
        self.redis = redis

    # ── Internal helpers ──────────────────────────────────────────────────────

    async def _get(self, code: str) -> GameState | None:
        data = await self.redis.get(f"game:{code}")
        return GameState.model_validate_json(data) if data else None

    async def _save(self, state: GameState) -> None:
        await self.redis.set(
            f"game:{state.room_code}", state.model_dump_json(), ex=_GAME_EXPIRE
        )

    # ── Public API ────────────────────────────────────────────────────────────

    async def create_game(self, room: RoomSchema, questions_data: list[dict]) -> GameState:
        questions = [QuestionState(**q) for q in questions_data]
        # If gamemaster mode, host is excluded from player_states
        player_states = {
            p.id: PlayerGameState(
                user_id=p.id,
                username=p.username,
                avatar=p.avatar,
                is_bot=p.is_bot,
                bot_difficulty=p.bot_difficulty,
            )
            for p in room.players
            if not (room.settings.gamemaster_mode and p.id == room.host_id)
        }
        state = GameState(
            room_code=room.code,
            questions=questions,
            current_index=0,
            question_start_time=time.time(),
            timer_seconds=room.settings.timer_seconds,
            player_states=player_states,
            question_source=room.settings.question_source,
            is_gamemaster_mode=room.settings.gamemaster_mode,
            gamemaster_id=room.host_id if room.settings.gamemaster_mode else None,
        )
        await self._save(state)
        return state

    async def get_game(self, code: str) -> GameState | None:
        return await self._get(code)

    async def get_game_for_user(self, user_id: str) -> GameState | None:
        code = await self.redis.get(f"user:{user_id}:room")
        if not code:
            return None
        return await self._get(code)

    def question_payload(self, state: GameState) -> dict:
        q = state.questions[state.current_index]
        return QuestionPayload(
            index=state.current_index,
            total=len(state.questions),
            question=q.question,
            answers=q.all_answers,
            category=q.category,
            difficulty=q.difficulty,
            timer_seconds=state.timer_seconds,
        ).model_dump(by_alias=True, mode="json")

    async def set_question_start_time(self, code: str) -> float:
        """Record the moment a question is sent; returns the timestamp."""
        state = await self._get(code)
        if not state:
            return time.time()
        state.question_start_time = time.time()
        await self._save(state)
        return state.question_start_time

    async def submit_answer(
        self, code: str, user_id: str, answer: str
    ) -> tuple[GameState, bool]:
        """Record an answer. Returns (updated_state, all_players_answered)."""
        state = await self._get(code)
        if not state or state.status != "question":
            raise ValueError("Not in question phase")
        if user_id in state.round_answers:
            raise ValueError("Already answered")
        if user_id not in state.player_states:
            raise ValueError("Not a participant")

        q = state.questions[state.current_index]
        state.round_answers[user_id] = PlayerRoundAnswer(
            answer=answer,
            answered_at=time.time(),
            correct=(answer == q.correct_answer),
        )
        await self._save(state)

        all_answered = set(state.player_states) == set(state.round_answers)
        return state, all_answered

    async def score_round(
        self, code: str
    ) -> tuple[GameState, list[PlayerRoundResult], list[LeaderboardEntry], str, bool] | None:
        """
        Score the current round.
        Returns None if the round has already been scored (idempotent guard).
        Otherwise returns (state, results, leaderboard, correct_answer, is_last).
        """
        state = await self._get(code)
        if not state or state.status in ("reveal", "finished"):
            return None

        state.status = "reveal"
        q = state.questions[state.current_index]

        # Rank correct answerers by speed
        correct_order = sorted(
            [(uid, ans) for uid, ans in state.round_answers.items() if ans.correct],
            key=lambda x: x[1].answered_at,
        )

        results: list[PlayerRoundResult] = []
        for uid, ps in state.player_states.items():
            ra = state.round_answers.get(uid)
            correct = ra.correct if ra else False
            answer_str = ra.answer if ra else None
            score_gained = 0

            if correct and ra:
                time_used = ra.answered_at - state.question_start_time
                time_remaining = max(0.0, state.timer_seconds - time_used)
                # Round to nearest 100 → one of 0 / 100 / 200 / 300 / 400 / 500
                time_bonus = round(time_remaining / state.timer_seconds * TIME_BONUS_STEPS) * 100

                speed_idx = next(
                    (i for i, (u, _) in enumerate(correct_order) if u == uid), None
                )
                speed_bonus = (
                    SPEED_BONUSES[speed_idx]
                    if speed_idx is not None and speed_idx < len(SPEED_BONUSES)
                    else 0
                )

                ps.correct_count += 1
                time_ms = time_used * 1000
                if ps.fastest_ms is None or time_ms < ps.fastest_ms:
                    ps.fastest_ms = time_ms
                ps.streak += 1
                ps.max_streak = max(ps.max_streak, ps.streak)
                streak_bonus = min((ps.streak - 1) * STREAK_BONUS_PER_LEVEL, STREAK_BONUS_MAX)
                score_gained = SCORE_BASE + time_bonus + speed_bonus + streak_bonus
            else:
                ps.wrong_count += 1
                ps.streak = 0

            ps.score += score_gained
            results.append(
                PlayerRoundResult(
                    user_id=uid,
                    answer=answer_str,
                    correct=correct,
                    score_gained=score_gained,
                    total_score=ps.score,
                    streak=ps.streak,
                )
            )

        sorted_ps = sorted(state.player_states.values(), key=lambda p: p.score, reverse=True)
        leaderboard = [
            LeaderboardEntry(
                user_id=ps.user_id,
                username=ps.username,
                avatar=ps.avatar,
                score=ps.score,
                streak=ps.streak,
                rank=i + 1,
            )
            for i, ps in enumerate(sorted_ps)
        ]

        is_last = state.current_index >= len(state.questions) - 1

        state.round_answers = {}
        if not is_last:
            state.current_index += 1
            state.status = "question"
        else:
            state.status = "finished"

        await self._save(state)
        return state, results, leaderboard, q.correct_answer, is_last

    def _compute_funny_awards(self, player_states: dict) -> list[FunnyAward]:
        ps_list = list(player_states.values())
        awards: list[FunnyAward] = []

        speed_candidates = [p for p in ps_list if p.fastest_ms is not None]
        if speed_candidates:
            fastest = min(speed_candidates, key=lambda p: p.fastest_ms)  # type: ignore[arg-type]
            awards.append(FunnyAward(
                emoji="⚡",
                title="Speed Demon",
                description=f"Fastest answer: {fastest.fastest_ms / 1000:.1f}s",  # type: ignore[operator]
                recipient=fastest.username,
                avatar=fastest.avatar,
            ))

        fumble_candidates = [p for p in ps_list if p.wrong_count > 0]
        if fumble_candidates:
            fumbler = max(fumble_candidates, key=lambda p: p.wrong_count)
            awards.append(FunnyAward(
                emoji="💀",
                title="Fumble King",
                description=f"{fumbler.wrong_count} wrong answer{'s' if fumbler.wrong_count != 1 else ''}",
                recipient=fumbler.username,
                avatar=fumbler.avatar,
            ))

        if ps_list:
            streak_best = max(ps_list, key=lambda p: p.max_streak)
            if streak_best.max_streak > 1:
                awards.append(FunnyAward(
                    emoji="🔥",
                    title="On Fire",
                    description=f"{streak_best.max_streak} answer streak",
                    recipient=streak_best.username,
                    avatar=streak_best.avatar,
                ))

        return awards

    def get_winner_id(self, state: GameState) -> str | None:
        if not state.player_states:
            return None
        return max(state.player_states.values(), key=lambda p: p.score).user_id

    def finish_game_payload(self, state: GameState) -> dict:
        sorted_ps = sorted(
            state.player_states.values(), key=lambda p: p.score, reverse=True
        )
        leaderboard = [
            LeaderboardEntry(
                user_id=ps.user_id,
                username=ps.username,
                avatar=ps.avatar,
                score=ps.score,
                streak=ps.streak,
                rank=i + 1,
            )
            for i, ps in enumerate(sorted_ps)
        ]
        funny_stats = self._compute_funny_awards(state.player_states)
        winner_id = leaderboard[0].user_id if leaderboard else None
        return GameEndPayload(
            leaderboard=leaderboard,
            winner_id=winner_id,
            funny_stats=funny_stats,
        ).model_dump(by_alias=True, mode="json")

    def round_end_payload(
        self,
        state: GameState,
        correct_answer: str,
        results: list[PlayerRoundResult],
        leaderboard: list[LeaderboardEntry],
        is_last: bool,
        skipped: bool = False,
    ) -> dict:
        # current_index was already incremented (or kept at last) in score_round / skip_round
        scored_index = (state.current_index - 1) if not is_last else state.current_index
        return RoundEndPayload(
            question_index=scored_index,
            correct_answer=correct_answer,
            results=results,
            leaderboard=leaderboard,
            is_last_question=is_last,
            skipped=skipped,
        ).model_dump(by_alias=True, mode="json")

    async def skip_round(
        self, code: str
    ) -> tuple[GameState, list[LeaderboardEntry], bool] | None:
        """Skip the current question — no scoring, no streak penalty."""
        state = await self._get(code)
        if not state or state.status in ("reveal", "finished"):
            return None

        state.status = "reveal"
        is_last = state.current_index >= len(state.questions) - 1

        sorted_ps = sorted(state.player_states.values(), key=lambda p: p.score, reverse=True)
        leaderboard = [
            LeaderboardEntry(
                user_id=ps.user_id,
                username=ps.username,
                avatar=ps.avatar,
                score=ps.score,
                streak=ps.streak,
                rank=i + 1,
            )
            for i, ps in enumerate(sorted_ps)
        ]

        state.round_answers = {}
        if not is_last:
            state.current_index += 1
            state.status = "question"
        else:
            state.status = "finished"

        await self._save(state)
        return state, leaderboard, is_last

    async def swap_question(self, code: str, new_question_data: dict) -> GameState | None:
        state = await self._get(code)
        if not state or state.status != "question":
            return None
        state.questions[state.current_index] = QuestionState(**new_question_data)
        await self._save(state)
        return state

    async def delete_game(self, code: str) -> None:
        await self.redis.delete(f"game:{code}")
