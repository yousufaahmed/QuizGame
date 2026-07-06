import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Logo from '../components/ui/Logo';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { SOCKET_EVENTS } from '../sockets/events';
import type { Room } from '../types';

type View = 'home' | 'join';

export default function LobbyPage() {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const [view, setView] = useState<View>('home');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const pendingRef = useRef<'create' | 'join' | null>(null);

  useEffect(() => {
    if (!socket) return;

    const onCreated = (data: { room: Room }) => {
      pendingRef.current = null;
      setIsCreating(false);
      navigate(`/room/${data.room.code}`);
    };

    const onJoined = (data: { room: Room }) => {
      pendingRef.current = null;
      setIsJoining(false);
      navigate(`/room/${data.room.code}`);
    };

    const onError = (data: { message: string }) => {
      setError(data.message);
      setIsCreating(false);
      setIsJoining(false);
      pendingRef.current = null;
    };

    socket.on(SOCKET_EVENTS.ROOM_CREATED, onCreated);
    socket.on(SOCKET_EVENTS.ROOM_JOINED, onJoined);
    socket.on(SOCKET_EVENTS.ERROR, onError);

    return () => {
      socket.off(SOCKET_EVENTS.ROOM_CREATED, onCreated);
      socket.off(SOCKET_EVENTS.ROOM_JOINED, onJoined);
      socket.off(SOCKET_EVENTS.ERROR, onError);
    };
  }, [socket, navigate]);

  function handleCreate() {
    if (!socket) return;
    setError('');
    setIsCreating(true);
    pendingRef.current = 'create';
    socket.emit(SOCKET_EVENTS.CREATE_ROOM, { settings: {} });
  }

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 6) {
      setError('Room code must be 6 characters');
      return;
    }
    if (!socket) return;
    setError('');
    setIsJoining(true);
    pendingRef.current = 'join';
    socket.emit(SOCKET_EVENTS.JOIN_ROOM, { code });
  }

  if (!socket) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-game-darker">
        <LoadingSpinner size="lg" label="Connecting…" />
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #1a0533 0%, #16213e 50%, #0d1b4f 100%)' }}
    >
      {/* Decorative blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-purple-700/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-blue-700/20 blur-3xl" />
      </div>

      {/* Profile button — top-right */}
      {!user?.isGuest && (
        <Link
          to="/profile"
          className="absolute top-5 right-5 flex items-center gap-2 rounded-full bg-game-panel/80 border border-white/10 px-3 py-2 hover:border-white/30 transition-colors"
        >
          <span className="text-xl">{user?.avatar}</span>
          <span className="text-sm text-gray-300 hidden sm:block max-w-24 truncate">{user?.username}</span>
        </Link>
      )}

      {/* Header */}
      <div className="relative mb-8 text-center animate-slide-up">
        <Logo size="md" />
        <p className="mt-2 text-sm text-gray-400">
          {user?.avatar} {user?.username}
          {user?.isGuest && <span className="ml-1 text-xs text-gray-500">(guest)</span>}
        </p>
      </div>

      <div className="relative w-full max-w-sm rounded-2xl bg-game-panel/80 backdrop-blur-sm border border-white/10 p-8 shadow-2xl animate-slide-up">
        {view === 'home' ? (
          <div className="flex flex-col gap-3">
            <Button
              variant="gold"
              size="lg"
              fullWidth
              isLoading={isCreating}
              onClick={handleCreate}
            >
              ✦ Create Room
            </Button>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => { setView('join'); setError(''); }}
            >
              Enter Room Code
            </Button>

            <div className="mt-2 border-t border-white/10 pt-4 flex gap-2">
              {!user?.isGuest && (
                <Link to="/profile">
                  <Button variant="ghost">
                    👤
                  </Button>
                </Link>
              )}
              <Link to="/questions">
                <Button variant="ghost" title="Question Bank">
                  📚
                </Button>
              </Link>
              <Button variant="ghost" fullWidth onClick={logout}>
                Logout
              </Button>
            </div>

            {error && (
              <p className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-400 text-center">
                {error}
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleJoin} className="flex flex-col gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Join a Room</h2>
              <p className="text-sm text-gray-400">Enter the 6-character code</p>
            </div>

            <Input
              label="Room code"
              placeholder="ABCDEF"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              maxLength={6}
              autoFocus
              error={error}
              className="text-center text-xl tracking-widest uppercase font-mono"
            />

            <div className="flex gap-3">
              <Button
                type="button"
                variant="ghost"
                fullWidth
                onClick={() => { setView('home'); setError(''); }}
              >
                Back
              </Button>
              <Button type="submit" variant="gold" fullWidth isLoading={isJoining}>
                Join
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
