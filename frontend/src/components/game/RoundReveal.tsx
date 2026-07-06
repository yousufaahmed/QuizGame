import { useEffect, useRef } from 'react';
import type { RoundEnd } from '../../types';
import { playCorrect, playWrong } from '../../utils/sounds';

interface Props {
  result: RoundEnd;
  myUserId: string | undefined;
}

export default function RoundReveal({ result, myUserId }: Props) {
  const mine = result.results.find((r) => r.userId === myUserId);
  const correctAnswerers = result.results.filter((r) => r.correct).length;
  const soundFiredRef = useRef(false);

  useEffect(() => {
    if (soundFiredRef.current) return;
    soundFiredRef.current = true;
    if (!mine || result.skipped) return;
    if (mine.correct) playCorrect();
    else playWrong();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (result.skipped) {
    return (
      <div className="flex flex-col items-center gap-4 py-2 animate-pop-in">
        <div className="w-full rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5 text-center">
          <p className="text-3xl font-black text-blue-300">⏭ Skipped</p>
          <p className="text-sm text-gray-400 mt-2">The gamemaster skipped this question</p>
        </div>
        {!result.isLastQuestion && (
          <p className="text-xs text-gray-500 animate-pulse">Next question coming up…</p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 py-2 animate-pop-in">
      {mine && (
        <div
          className={[
            'w-full rounded-2xl border p-5 text-center',
            mine.correct
              ? 'bg-green-500/10 border-green-500/40'
              : 'bg-red-500/10 border-red-500/40',
          ].join(' ')}
        >
          <p className="text-3xl font-black">
            {mine.correct ? '✓ Correct!' : '✗ Wrong'}
          </p>
          {mine.correct && (
            <p className="mt-1 text-game-gold text-xl font-bold">
              +{mine.scoreGained.toLocaleString()} pts
            </p>
          )}
          {mine.streak > 1 && (
            <p className="text-sm text-orange-400 mt-1">🔥 {mine.streak} streak!</p>
          )}
        </div>
      )}

      <div className="w-full rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3">
        <p className="text-xs text-gray-400 mb-1">Correct answer</p>
        <p className="text-white font-semibold">{result.correctAnswer}</p>
      </div>

      <p className="text-sm text-gray-400">
        {correctAnswerers === 0
          ? 'Nobody got it right this round'
          : `${correctAnswerers} player${correctAnswerers !== 1 ? 's' : ''} answered correctly`}
      </p>

      {!result.isLastQuestion && (
        <p className="text-xs text-gray-500 animate-pulse">Next question coming up…</p>
      )}
    </div>
  );
}
