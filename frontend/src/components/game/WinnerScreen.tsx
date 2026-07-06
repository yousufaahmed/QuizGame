import type { GameEnd } from '../../types';
import Button from '../ui/Button';
import Leaderboard from './Leaderboard';

interface Props {
  gameEnd: GameEnd;
  myUserId: string | undefined;
  onPlayAgain: () => void;
}

export default function WinnerScreen({ gameEnd, myUserId, onPlayAgain }: Props) {
  const winner = gameEnd.leaderboard[0];
  const iWon = winner?.userId === myUserId;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="text-center">
        <p className="text-6xl mb-3">{iWon ? '🏆' : '🎉'}</p>
        <h2 className="text-3xl font-black text-game-gold">
          {iWon ? 'You Won!' : `${winner?.username ?? 'Someone'} Wins!`}
        </h2>
        <p className="text-gray-400 mt-1 text-sm">
          Final score: {winner?.score.toLocaleString()} points
        </p>
      </div>

      {gameEnd.funnyStats.length > 0 && (
        <div className="w-full rounded-2xl border border-white/10 bg-game-panel/60 p-4">
          <p className="text-xs uppercase tracking-widest text-gray-400 mb-3">Game Awards</p>
          <div className="space-y-3">
            {gameEnd.funnyStats.map((award, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-2xl shrink-0">{award.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white">{award.title}</p>
                  <p className="text-xs text-gray-400">{award.description}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-base">{award.avatar}</span>
                  <span className="text-xs text-gray-300">{award.recipient}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Leaderboard entries={gameEnd.leaderboard} myUserId={myUserId} title="Final Results" />

      <Button variant="gold" size="lg" onClick={onPlayAgain}>
        Back to Lobby
      </Button>
    </div>
  );
}
