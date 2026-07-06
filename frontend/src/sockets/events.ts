/**
 * All socket.io event name constants — single source of truth.
 *
 * Keep these in sync with the backend socket event handlers.
 * Use these constants everywhere instead of raw strings to catch
 * typos at compile time.
 */

export const SOCKET_EVENTS = {
  // ── Room lifecycle (client → server) ───────────────────────────────────────
  CREATE_ROOM: 'create_room',
  JOIN_ROOM: 'join_room',
  LEAVE_ROOM: 'leave_room',
  PLAYER_READY: 'player_ready',
  START_GAME: 'start_game',
  KICK_PLAYER: 'kick_player',
  UPDATE_SETTINGS: 'update_settings',
  REMATCH_VOTE: 'rematch_vote',

  // ── Gameplay (client → server) ─────────────────────────────────────────────
  SUBMIT_ANSWER: 'submit_answer',
  USE_LIFELINE: 'use_lifeline',

  // ── Chat (client → server) ─────────────────────────────────────────────────
  SEND_REACTION: 'send_reaction',
  SEND_CHAT: 'send_chat',

  // ── Bot (client → server) ──────────────────────────────────────────────────
  ADD_BOT: 'add_bot',
  REMOVE_BOT: 'remove_bot',

  // ── Gamemaster (client → server) ──────────────────────────────────────────
  GM_SKIP: 'gm_skip',
  GM_SWAP: 'gm_swap',
  GM_NEXT: 'gm_next',

  // ── Room lifecycle (server → client) ───────────────────────────────────────
  ROOM_CREATED: 'room_created',
  ROOM_JOINED: 'room_joined',
  ROOM_LEFT: 'room_left',
  ROOM_STATE: 'room_state',
  PLAYER_JOINED: 'player_joined',
  PLAYER_LEFT: 'player_left',
  PLAYER_READY_CHANGED: 'player_ready_changed',
  PLAYER_KICKED: 'player_kicked',
  HOST_CHANGED: 'host_changed',
  SETTINGS_UPDATED: 'settings_updated',

  // ── Gameplay (server → client) ─────────────────────────────────────────────
  GAME_STARTING: 'game_starting',    // countdown before first question
  GAME_CONTEXT: 'game_context',      // { isGamemasterMode, gamemasterId }
  QUESTION: 'question',              // new question payload
  GM_QUESTION: 'gm_question',        // question + correctAnswer (gamemaster only)
  GM_AWAITING_NEXT: 'gm_awaiting_next', // tells gamemaster to click Next
  ANSWER_LOCKED: 'answer_locked',    // confirmation your answer was received
  PLAYER_ANSWERED: 'player_answered', // { userId } — someone answered
  TIMER_UPDATE: 'timer_update',      // { timeRemaining: number }
  ROUND_END: 'round_end',            // reveals correct answer + per-player scores
  SCORE_UPDATE: 'score_update',      // leaderboard snapshot
  GAME_END: 'game_end',              // final leaderboard + winner

  // ── Chat (server → client) ─────────────────────────────────────────────────
  REACTION: 'reaction',
  CHAT_MESSAGE: 'chat_message',

  // ── Lifelines (server → client) ────────────────────────────────────────────
  LIFELINE_RESULT: 'lifeline_result',

  // ── Connection ─────────────────────────────────────────────────────────────
  RECONNECTED: 'reconnected',        // server confirms successful reconnect

  // ── Errors ─────────────────────────────────────────────────────────────────
  ERROR: 'error',                    // { code: string, message: string }
} as const

export type SocketEventName = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS]
