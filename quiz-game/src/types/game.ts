export interface Player {
  id: string;
  name: string;
  avatar: string;
  currentQuestion: number;
  money: number;
  lifelines: {
    fiftyFifty: boolean;
    askAudience: boolean;
    phoneFriend: boolean;
  };
  hasQuit: boolean;
  isEliminated: boolean;
  score: number;
  streak: number;
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  explanation?: string;
}

export interface GameState {
  gameId: string;
  hostId: string;
  players: Player[];
  currentQuestion: number;
  questions: Question[];
  gameStatus: 'waiting' | 'playing' | 'finished';
  currentRound: number;
  timeRemaining: number;
  answers: { [playerId: string]: number };
  lifelineResults: {
    fiftyFifty?: number[];
    askAudience?: { [option: number]: number };
    phoneFriend?: { playerId: string; suggestion: number };
  };
  moneyLadder: number[];
}

export interface GameSettings {
  maxPlayers: number;
  timePerQuestion: number;
  enableLifelines: boolean;
  customQuestions: boolean;
}

export interface LifelineResult {
  type: 'fiftyFifty' | 'askAudience' | 'phoneFriend';
  data: any;
}

export interface GameEvent {
  type: 'playerJoined' | 'playerLeft' | 'questionAnswered' | 'lifelineUsed' | 'playerQuit' | 'gameEnded';
  data: any;
  timestamp: number;
}

export interface Avatar {
  id: string;
  name: string;
  image: string;
  gender: 'male' | 'female';
}

export interface MoneyLadderItem {
  level: number;
  amount: number;
  isGuaranteed: boolean;
  isCurrent: boolean;
  isPassed: boolean;
}

export const MONEY_LADDER: number[] = [
  100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000
];

export const GUARANTEED_AMOUNTS: number[] = [1000, 32000];

export const DIFFICULTY_MULTIPLIERS = {
  easy: 1,
  medium: 1.5,
  hard: 2
};

export const LIFELINE_NAMES = {
  fiftyFifty: '50:50',
  askAudience: 'Ask the Audience',
  phoneFriend: 'Phone a Friend'
}; 