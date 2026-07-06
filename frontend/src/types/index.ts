/**
 * Shared TypeScript types for the entire frontend.
 *
 * Keep these in sync with the Pydantic schemas in backend/app/schemas/.
 * Grow this file as phases progress — DO NOT put component-local types here.
 */

// ── Users ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string
  username: string
  email?: string
  avatar: string       // emoji or symbol string, e.g. "🦊"
  isGuest: boolean
  createdAt: string    // ISO 8601
  wins: number
  totalGames: number
  totalCorrect: number
  totalWrong: number
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface AuthTokens {
  accessToken: string
  tokenType: 'bearer'
}

/** Response shape from /auth/register, /auth/login, /auth/guest */
export interface TokenResponse {
  accessToken: string
  tokenType: 'bearer'
  user: User
}

// ── Room / Lobby ──────────────────────────────────────────────────────────────

export type RoomStatus = 'waiting' | 'starting' | 'in_progress' | 'finished'

export type QuestionSource = 'seeded' | 'custom' | 'mixed'

export interface GameSettings {
  questionCount: number
  timerSeconds: number
  category: string | null       // null = any, or category name e.g. "History"
  difficulty: Difficulty | null // null = any
  maxPlayers: number
  allowGuests: boolean
  questionSource: QuestionSource
  gamemasterMode: boolean
}

export interface Question {
  id: string
  questionText: string
  correctAnswer: string
  wrongAnswers: string[]
  category: string
  difficulty: string
  source: string
  createdBy: string | null
  createdAt: string
}

export interface Room {
  id: string
  code: string
  hostId: string
  status: RoomStatus
  settings: GameSettings
  players: Player[]
  createdAt: string
}

// ── Players ───────────────────────────────────────────────────────────────────

export interface Player {
  id: string           // user UUID — unique identifier for this player
  username: string
  avatar: string
  isHost: boolean
  isReady: boolean
  score: number
  streak: number
  isConnected: boolean
  isBot: boolean
  botDifficulty: string | null
  joinedAt: string     // ISO 8601 — used for ordering; not displayed
}

// ── Gameplay ──────────────────────────────────────────────────────────────────

export type Difficulty = 'easy' | 'medium' | 'hard'

/** Mirrors QuestionPayload from backend/app/schemas/game.py */
export interface GameQuestion {
  index: number
  total: number
  question: string
  answers: string[]      // shuffled by server
  category: string
  difficulty: string
  timerSeconds: number
}

/** Per-player result included in round_end */
export interface PlayerRoundResult {
  userId: string
  answer: string | null  // null if didn't answer in time
  correct: boolean
  scoreGained: number
  totalScore: number
  streak: number
}

/** Leaderboard row included in round_end and game_end */
export interface GameLeaderboardEntry {
  userId: string
  username: string
  avatar: string
  score: number
  streak: number
  rank: number
}

/** round_end event payload */
export interface RoundEnd {
  questionIndex: number
  correctAnswer: string
  results: PlayerRoundResult[]
  leaderboard: GameLeaderboardEntry[]
  isLastQuestion: boolean
  skipped?: boolean
}

/** game_end event payload */
export interface FunnyAward {
  emoji: string
  title: string
  description: string
  recipient: string
  avatar: string
}

export interface GameEnd {
  leaderboard: GameLeaderboardEntry[]
  winnerId: string | null
  funnyStats: FunnyAward[]
}

export interface ChatEntry {
  id: string
  userId: string
  username: string
  avatar: string
  message: string
  type: 'chat' | 'reaction' | 'system'
  timestamp: number
}

export interface FloatingReaction {
  id: string
  emoji: string
  x: number
}

export type GameScreenPhase = 'loading' | 'question' | 'locked' | 'reveal' | 'finished'

export interface GameContext {
  isGamemasterMode: boolean
  gamemasterId: string | null
}

// ── Lifelines (Phase 5) ───────────────────────────────────────────────────────

export type LifelineType = '50_50' | 'skip'
