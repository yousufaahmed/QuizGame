import { useCallback, useEffect, useRef, useState } from 'react';
import { SOCKET_EVENTS } from '../sockets/events';
import type { GameContext, GameEnd, GameQuestion, GameScreenPhase, RoundEnd } from '../types';
import { useAuth } from './useAuth';
import { useSocket } from './useSocket';

interface UseGameResult {
  phase: GameScreenPhase;
  question: GameQuestion | null;
  selectedAnswer: string | null;
  timeLeft: number;
  roundResult: RoundEnd | null;
  gameEnd: GameEnd | null;
  myRoundResult: RoundEnd['results'][number] | null;
  submitAnswer: (answer: string) => void;
  // Gamemaster fields
  isGamemaster: boolean;
  gamemasterId: string | null;
  gmCorrectAnswer: string | null;
  answeredCount: number;
  awaitingGmNext: boolean;
  isLastQuestion: boolean;
  gmSkip: () => void;
  gmSwap: () => void;
  gmNext: () => void;
}

export function useGame(code: string | undefined): UseGameResult {
  const socket = useSocket();
  const { user } = useAuth();

  const [phase, setPhase] = useState<GameScreenPhase>('loading');
  const [question, setQuestion] = useState<GameQuestion | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [roundResult, setRoundResult] = useState<RoundEnd | null>(null);
  const [gameEnd, setGameEnd] = useState<GameEnd | null>(null);

  const [gameContext, setGameContext] = useState<GameContext | null>(null);
  const [gmCorrectAnswer, setGmCorrectAnswer] = useState<string | null>(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [awaitingGmNext, setAwaitingGmNext] = useState(false);
  const [isLastQuestion, setIsLastQuestion] = useState(false);

  const lockedRef = useRef(false);

  const isGamemaster =
    !!gameContext?.isGamemasterMode && gameContext.gamemasterId === user?.id;

  useEffect(() => {
    if (!socket) return;

    const onGameContext = (data: GameContext) => {
      setGameContext(data);
    };

    const onQuestion = (data: GameQuestion) => {
      lockedRef.current = false;
      setQuestion(data);
      setSelectedAnswer(null);
      setTimeLeft(data.timerSeconds);
      setRoundResult(null);
      setGmCorrectAnswer(null);
      setAnsweredCount(0);
      setAwaitingGmNext(false);
      setPhase('question');
    };

    const onGmQuestion = (data: GameQuestion & { correctAnswer: string }) => {
      setGmCorrectAnswer(data.correctAnswer);
    };

    const onPlayerAnswered = () => {
      setAnsweredCount((c) => c + 1);
    };

    const onAnswerLocked = (data: { answer: string }) => {
      if (!lockedRef.current) {
        lockedRef.current = true;
        setSelectedAnswer(data.answer);
        setPhase('locked');
      }
    };

    const onTimerUpdate = (data: { timeRemaining: number }) => {
      setTimeLeft(data.timeRemaining);
    };

    const onRoundEnd = (data: RoundEnd) => {
      setRoundResult(data);
      setIsLastQuestion(data.isLastQuestion);
      setPhase('reveal');
    };

    const onGmAwaitingNext = (data: { isLast: boolean }) => {
      setIsLastQuestion(data.isLast);
      setAwaitingGmNext(true);
    };

    const onGameEnd = (data: GameEnd) => {
      setGameEnd(data);
      setPhase('finished');
    };

    socket.on(SOCKET_EVENTS.GAME_CONTEXT, onGameContext);
    socket.on(SOCKET_EVENTS.QUESTION, onQuestion);
    socket.on(SOCKET_EVENTS.GM_QUESTION, onGmQuestion);
    socket.on(SOCKET_EVENTS.PLAYER_ANSWERED, onPlayerAnswered);
    socket.on(SOCKET_EVENTS.ANSWER_LOCKED, onAnswerLocked);
    socket.on(SOCKET_EVENTS.TIMER_UPDATE, onTimerUpdate);
    socket.on(SOCKET_EVENTS.ROUND_END, onRoundEnd);
    socket.on(SOCKET_EVENTS.GM_AWAITING_NEXT, onGmAwaitingNext);
    socket.on(SOCKET_EVENTS.GAME_END, onGameEnd);

    return () => {
      socket.off(SOCKET_EVENTS.GAME_CONTEXT, onGameContext);
      socket.off(SOCKET_EVENTS.QUESTION, onQuestion);
      socket.off(SOCKET_EVENTS.GM_QUESTION, onGmQuestion);
      socket.off(SOCKET_EVENTS.PLAYER_ANSWERED, onPlayerAnswered);
      socket.off(SOCKET_EVENTS.ANSWER_LOCKED, onAnswerLocked);
      socket.off(SOCKET_EVENTS.TIMER_UPDATE, onTimerUpdate);
      socket.off(SOCKET_EVENTS.ROUND_END, onRoundEnd);
      socket.off(SOCKET_EVENTS.GM_AWAITING_NEXT, onGmAwaitingNext);
      socket.off(SOCKET_EVENTS.GAME_END, onGameEnd);
    };
  }, [socket]);

  const submitAnswer = useCallback(
    (answer: string) => {
      if (!socket || phase !== 'question') return;
      socket.emit(SOCKET_EVENTS.SUBMIT_ANSWER, { answer });
    },
    [socket, phase],
  );

  const gmSkip = useCallback(() => socket?.emit(SOCKET_EVENTS.GM_SKIP), [socket]);
  const gmSwap = useCallback(() => socket?.emit(SOCKET_EVENTS.GM_SWAP), [socket]);
  const gmNext = useCallback(() => {
    socket?.emit(SOCKET_EVENTS.GM_NEXT);
    setAwaitingGmNext(false);
  }, [socket]);

  const myRoundResult =
    roundResult?.results.find((r) => r.userId === user?.id) ?? null;

  return {
    phase,
    question,
    selectedAnswer,
    timeLeft,
    roundResult,
    gameEnd,
    myRoundResult,
    submitAnswer,
    isGamemaster,
    gamemasterId: gameContext?.gamemasterId ?? null,
    gmCorrectAnswer,
    answeredCount,
    awaitingGmNext,
    isLastQuestion,
    gmSkip,
    gmSwap,
    gmNext,
  };
}
