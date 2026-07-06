import { useEffect, useRef, useState } from 'react';

interface Props {
  timeLeft: number;
  totalTime: number;
}

export default function TimerBar({ timeLeft, totalTime }: Props) {
  const [display, setDisplay] = useState(timeLeft);
  const rafRef = useRef(0);
  const displayRef = useRef(timeLeft);
  const lastTickRef = useRef(performance.now());

  // Snap to the authoritative server value on each server tick
  useEffect(() => {
    displayRef.current = timeLeft;
    lastTickRef.current = performance.now();
    setDisplay(timeLeft);
  }, [timeLeft]);

  // Smooth countdown via requestAnimationFrame (~60 fps)
  useEffect(() => {
    const tick = (now: number) => {
      const dt = (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;
      const next = Math.max(0, displayRef.current - dt);
      displayRef.current = next;
      setDisplay(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const pct = totalTime > 0 ? Math.max(0, (display / totalTime) * 100) : 0;
  const danger = pct <= 25;
  const warning = pct <= 50 && !danger;

  return (
    <div className="w-full">
      <div className="flex justify-between text-xs font-mono mb-1">
        <span className={danger ? 'text-red-400 font-bold' : 'text-gray-400'}>
          {Math.ceil(display)}s
        </span>
        <span className="text-gray-500">{totalTime}s</span>
      </div>
      <div className="h-3 rounded-full bg-white/10 overflow-hidden">
        <div
          className={[
            'h-full rounded-full',
            danger ? 'bg-red-500' : warning ? 'bg-yellow-400' : 'bg-game-gold',
          ].join(' ')}
          style={{ width: `${pct.toFixed(2)}%` }}
        />
      </div>
    </div>
  );
}
