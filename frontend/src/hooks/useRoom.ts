import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SOCKET_EVENTS } from '../sockets/events';
import type { Difficulty, GameSettings, Player, Room } from '../types';
import { useAuth } from './useAuth';
import { useSocket } from './useSocket';

interface RoomActions {
  toggleReady: () => void;
  kick: (userId: string) => void;
  updateSettings: (s: Partial<GameSettings>) => void;
  startGame: () => void;
  leave: () => void;
  addBot: (difficulty: Difficulty) => void;
  removeBot: () => void;
}

interface UseRoomResult {
  room: Room | null;
  myPlayer: Player | null;
  isHost: boolean;
  error: string | null;
  actions: RoomActions;
}

export function useRoom(code: string | undefined): UseRoomResult {
  const [room, setRoom] = useState<Room | null>(null);
  const [error, setError] = useState<string | null>(null);
  const socket = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();
  const joinedCodeRef = useRef<string | null>(null);
  // Only emit LEAVE_ROOM if the server confirmed the join. This prevents
  // React 18 StrictMode's double-invoke from firing leave_room before
  // room_joined arrives, which would delete the room immediately.
  const confirmedJoinRef = useRef(false);
  // Set true when game_starting fires so cleanup skips LEAVE_ROOM —
  // players must remain in the socket.io channel to receive game events.
  const gameStartingRef = useRef(false);

  useEffect(() => {
    if (!socket || !code) return;
    if (joinedCodeRef.current === code) return;

    joinedCodeRef.current = code;
    confirmedJoinRef.current = false;
    gameStartingRef.current = false;
    socket.emit(SOCKET_EVENTS.JOIN_ROOM, { code });

    const onRoomJoined = (data: { room: Room }) => {
      confirmedJoinRef.current = true;
      setRoom(data.room);
    };
    const onRoomState = (data: { room: Room }) => setRoom(data.room);
    const onError = (data: { message: string }) => setError(data.message);
    const onKicked = () => navigate('/lobby', { replace: true });
    const onGameStarting = () => {
      gameStartingRef.current = true;
      navigate(`/game/${code}`, { replace: true });
    };

    socket.on(SOCKET_EVENTS.ROOM_JOINED, onRoomJoined);
    socket.on(SOCKET_EVENTS.ROOM_STATE, onRoomState);
    socket.on(SOCKET_EVENTS.ERROR, onError);
    socket.on(SOCKET_EVENTS.PLAYER_KICKED, onKicked);
    socket.on(SOCKET_EVENTS.GAME_STARTING, onGameStarting);

    return () => {
      socket.off(SOCKET_EVENTS.ROOM_JOINED, onRoomJoined);
      socket.off(SOCKET_EVENTS.ROOM_STATE, onRoomState);
      socket.off(SOCKET_EVENTS.ERROR, onError);
      socket.off(SOCKET_EVENTS.PLAYER_KICKED, onKicked);
      socket.off(SOCKET_EVENTS.GAME_STARTING, onGameStarting);
      // Don't leave if game is starting — player must stay in channel for game events
      if (confirmedJoinRef.current && !gameStartingRef.current) {
        socket.emit(SOCKET_EVENTS.LEAVE_ROOM);
        confirmedJoinRef.current = false;
      }
      joinedCodeRef.current = null;
    };
  }, [socket, code, navigate]);

  const myPlayer = room?.players.find((p) => p.id === user?.id) ?? null;
  const isHost = myPlayer?.isHost ?? false;

  const actions: RoomActions = {
    toggleReady: useCallback(
      () => socket?.emit(SOCKET_EVENTS.PLAYER_READY),
      [socket],
    ),
    kick: useCallback(
      (userId: string) => socket?.emit(SOCKET_EVENTS.KICK_PLAYER, { userId }),
      [socket],
    ),
    updateSettings: useCallback(
      (s: Partial<GameSettings>) =>
        socket?.emit(SOCKET_EVENTS.UPDATE_SETTINGS, { settings: s }),
      [socket],
    ),
    startGame: useCallback(
      () => socket?.emit(SOCKET_EVENTS.START_GAME),
      [socket],
    ),
    leave: useCallback(() => {
      socket?.emit(SOCKET_EVENTS.LEAVE_ROOM);
      navigate('/lobby', { replace: true });
    }, [socket, navigate]),
    addBot: useCallback(
      (difficulty: Difficulty) => socket?.emit(SOCKET_EVENTS.ADD_BOT, { difficulty }),
      [socket],
    ),
    removeBot: useCallback(
      () => socket?.emit(SOCKET_EVENTS.REMOVE_BOT),
      [socket],
    ),
  };

  return { room, myPlayer, isHost, error, actions };
}
