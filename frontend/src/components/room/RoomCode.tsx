import { useState } from 'react';

interface Props {
  code: string;
}

export default function RoomCode({ code }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <p className="text-xs uppercase tracking-widest text-gray-400">Room Code</p>
      <div className="flex items-center gap-3">
        <span className="text-4xl font-black tracking-[0.25em] text-game-gold font-mono">
          {code}
        </span>
        <button
          onClick={copy}
          className="rounded-lg border border-white/20 bg-game-panel px-3 py-1.5 text-xs text-gray-300 hover:bg-white/10 transition-colors"
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <p className="text-xs text-gray-500">Share this code for others to join</p>
    </div>
  );
}
