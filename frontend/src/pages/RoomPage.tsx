import { useState } from 'react';
import { useParams } from 'react-router-dom';
import GameSettingsPanel from '../components/room/GameSettingsPanel';
import PlayerList from '../components/room/PlayerList';
import RoomCode from '../components/room/RoomCode';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Logo from '../components/ui/Logo';
import { useAuth } from '../hooks/useAuth';
import { useRoom } from '../hooks/useRoom';
import type { Difficulty } from '../types';

const BOT_DIFFICULTIES: { value: Difficulty; label: string; emoji: string; desc: string }[] = [
  { value: 'easy', label: 'Easy', emoji: '🤖', desc: '25% accuracy, slow' },
  { value: 'medium', label: 'Medium', emoji: '🦾', desc: '55% accuracy, average' },
  { value: 'hard', label: 'Hard', emoji: '💀', desc: '85% accuracy, fast' },
];

export default function RoomPage() {
  const { code } = useParams<{ code: string }>();
  const { user } = useAuth();
  const { room, myPlayer, isHost, error, actions } = useRoom(code);
  const [botDifficulty, setBotDifficulty] = useState<Difficulty>('medium');

  if (!room) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-game-darker">
        {error ? (
          <div className="text-center">
            <p className="text-xl text-red-400">{error}</p>
            <button
              onClick={actions.leave}
              className="mt-4 text-sm text-gray-400 hover:text-white"
            >
              ← Back to lobby
            </button>
          </div>
        ) : (
          <LoadingSpinner size="lg" label="Joining room…" />
        )}
      </div>
    );
  }

  const botPlayer = room.players.find((p) => p.isBot);
  const humanPlayers = room.players.filter((p) => !p.isBot);
  const readyCount = room.players.filter((p) => p.isReady || p.isHost).length;
  const canStart = isHost && room.players.length >= 2;

  return (
    <div
      className="min-h-screen px-4 py-8"
      style={{ background: 'linear-gradient(135deg, #1a0533 0%, #16213e 50%, #0d1b4f 100%)' }}
    >
      {/* Decorative blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-80 h-80 rounded-full bg-purple-700/15 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-80 h-80 rounded-full bg-blue-700/15 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-lg flex flex-col gap-5">

        {/* Top logo */}
        <div className="flex items-center justify-between">
          <Logo size="sm" />
          <span className="text-xs text-gray-500 font-mono">Room {room.code}</span>
        </div>

        {/* Room code */}
        <div className="rounded-2xl bg-game-panel/80 backdrop-blur-sm border border-white/10 p-6 text-center">
          <RoomCode code={room.code} />
        </div>

        {/* Status bar */}
        <div className="flex items-center justify-between text-sm text-gray-400 px-1">
          <span>
            {humanPlayers.length} / {room.settings.maxPlayers} players
            {botPlayer && <span className="ml-1 text-xs text-purple-400">(+1 bot)</span>}
          </span>
          <span>
            {readyCount}/{room.players.length} ready
          </span>
        </div>

        {/* Player list */}
        <PlayerList
          players={room.players}
          hostId={room.hostId}
          currentUserId={user?.id ?? ''}
          isHost={isHost}
          onKick={actions.kick}
        />

        {/* Bot section — host only */}
        {isHost && (
          <div className="rounded-2xl bg-game-panel/80 backdrop-blur-sm border border-purple-500/20 p-5">
            <p className="text-xs uppercase tracking-widest text-purple-400 mb-3">🤖 AI Opponent</p>

            {botPlayer ? (
              <div className="flex items-center gap-3">
                <span className="text-2xl">{botPlayer.avatar}</span>
                <div className="flex-1">
                  <p className="text-sm font-bold text-white">{botPlayer.username}</p>
                  <p className="text-xs text-gray-400 capitalize">{botPlayer.botDifficulty} difficulty</p>
                </div>
                <Button variant="ghost" onClick={actions.removeBot}>
                  Remove
                </Button>
              </div>
            ) : room.players.length >= room.settings.maxPlayers ? (
              <p className="text-sm text-gray-500">Room is full — remove a player to add a bot.</p>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-2">
                  {BOT_DIFFICULTIES.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setBotDifficulty(d.value)}
                      className={[
                        'rounded-xl border p-3 text-center transition-all',
                        botDifficulty === d.value
                          ? 'border-purple-400 bg-purple-500/20 ring-2 ring-purple-400/30'
                          : 'border-white/10 bg-white/5 hover:border-white/20',
                      ].join(' ')}
                    >
                      <div className="text-xl mb-1">{d.emoji}</div>
                      <div className="text-xs font-bold text-white">{d.label}</div>
                      <div className="text-xs text-gray-500 mt-0.5 leading-tight">{d.desc}</div>
                    </button>
                  ))}
                </div>
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => actions.addBot(botDifficulty)}
                >
                  Add {botDifficulty.charAt(0).toUpperCase() + botDifficulty.slice(1)} Bot
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Settings — host only */}
        {isHost && (
          <GameSettingsPanel
            settings={room.settings}
            onUpdate={actions.updateSettings}
          />
        )}

        {/* Non-host: read-only settings */}
        {!isHost && (
          <div className="rounded-xl bg-game-panel/80 backdrop-blur-sm border border-white/10 p-4 text-sm text-gray-400">
            <p className="text-xs uppercase tracking-widest mb-2">Game Settings</p>
            <div className="grid grid-cols-2 gap-y-1">
              <span>Questions</span><span className="text-white">{room.settings.questionCount}</span>
              <span>Timer</span><span className="text-white">{room.settings.timerSeconds}s</span>
              <span>Category</span><span className="text-white">{room.settings.category ?? 'Any'}</span>
              <span>Difficulty</span><span className="text-white capitalize">{room.settings.difficulty ?? 'Any'}</span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-3">
          {isHost ? (
            <Button
              variant="gold"
              size="lg"
              fullWidth
              disabled={!canStart}
              onClick={actions.startGame}
            >
              {canStart ? '▶ Start Game' : 'Need at least 2 players'}
            </Button>
          ) : (
            <Button
              variant={myPlayer?.isReady ? 'ghost' : 'primary'}
              size="lg"
              fullWidth
              onClick={actions.toggleReady}
            >
              {myPlayer?.isReady ? '✓ Ready — click to unready' : 'Mark as Ready'}
            </Button>
          )}

          <Button variant="ghost" fullWidth onClick={actions.leave}>
            Leave Room
          </Button>
        </div>

        {error && (
          <p className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-400 text-center">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
