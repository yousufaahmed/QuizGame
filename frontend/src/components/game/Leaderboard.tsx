import type { GameLeaderboardEntry } from '../../types';

interface Props {
  entries: GameLeaderboardEntry[];
  myUserId: string | undefined;
  title?: string;
}

export default function Leaderboard({ entries, myUserId, title = 'Leaderboard' }: Props) {
  return (
    <div className="rounded-2xl border border-white/10 bg-game-panel overflow-hidden">
      <div className="px-4 py-3 border-b border-white/10">
        <p className="text-xs uppercase tracking-widest text-gray-400">{title}</p>
      </div>
      <ul>
        {entries.map((e) => {
          const isMe = e.userId === myUserId;
          return (
            <li
              key={e.userId}
              className={[
                'flex items-center gap-3 px-4 py-3 border-b border-white/5 last:border-0',
                isMe ? 'bg-game-gold/5' : '',
              ].join(' ')}
            >
              <span
                className={[
                  'w-7 text-center font-black text-sm',
                  e.rank === 1
                    ? 'text-yellow-400'
                    : e.rank === 2
                    ? 'text-gray-300'
                    : e.rank === 3
                    ? 'text-orange-400'
                    : 'text-gray-500',
                ].join(' ')}
              >
                {e.rank === 1 ? '🥇' : e.rank === 2 ? '🥈' : e.rank === 3 ? '🥉' : `#${e.rank}`}
              </span>
              <span className="text-xl">{e.avatar}</span>
              <span className={['font-semibold text-sm flex-1', isMe ? 'text-game-gold' : 'text-white'].join(' ')}>
                {e.username}
                {isMe && <span className="ml-1 text-xs text-gray-500">(you)</span>}
              </span>
              <span className="font-mono text-sm font-bold text-white">
                {e.score.toLocaleString()}
              </span>
              {e.streak > 1 && (
                <span className="text-xs text-orange-400">🔥{e.streak}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
