import type { Player } from '../../types';

interface Props {
  players: Player[];
  hostId: string;
  currentUserId: string;
  isHost: boolean;
  onKick: (userId: string) => void;
}

export default function PlayerList({ players, hostId, currentUserId, isHost, onKick }: Props) {
  return (
    <div className="flex flex-col gap-2">
      {players.map((player) => (
        <div
          key={player.id}
          className={[
            'flex items-center justify-between rounded-xl border px-4 py-3',
            player.isBot
              ? 'bg-purple-900/20 border-purple-500/30'
              : 'bg-game-panel border-white/10',
          ].join(' ')}
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">{player.avatar}</span>
            <div>
              <p className="font-semibold text-white leading-tight">
                {player.username}
                {player.id === currentUserId && (
                  <span className="ml-2 text-xs text-gray-400">(you)</span>
                )}
                {player.isBot && (
                  <span className="ml-2 text-xs text-purple-400">AI</span>
                )}
              </p>
              {player.id === hostId && (
                <p className="text-xs text-game-gold">Host</p>
              )}
              {player.isBot && player.botDifficulty && (
                <p className="text-xs text-purple-400 capitalize">{player.botDifficulty} bot</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Status badge */}
            <span
              className={[
                'rounded-full px-2 py-0.5 text-xs font-medium',
                player.isBot
                  ? 'bg-purple-500/20 text-purple-300'
                  : player.isHost
                    ? 'bg-game-gold/20 text-game-gold'
                    : player.isReady
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-white/10 text-gray-400',
              ].join(' ')}
            >
              {player.isBot ? 'Bot' : player.isHost ? 'Host' : player.isReady ? 'Ready' : 'Not ready'}
            </span>

            {/* Kick button — only for non-bot players, only host sees it */}
            {isHost && !player.isBot && player.id !== currentUserId && (
              <button
                onClick={() => onKick(player.id)}
                className="rounded px-2 py-0.5 text-xs text-red-400 hover:bg-red-500/10 transition-colors"
              >
                Kick
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
