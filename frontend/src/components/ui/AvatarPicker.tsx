const AVATARS = [
  '🦁', '🐯', '🦊', '🐺', '🦝', '🦄',
  '🐉', '🦋', '🐼', '🐨', '🦸', '🎮',
  '🎯', '🚀', '⭐', '🔥', '💎', '🎭',
  '🌟', '🎲', '🧠', '👑',
];

interface Props {
  value: string;
  onChange: (avatar: string) => void;
}

export default function AvatarPicker({ value, onChange }: Props) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-gray-300">Choose your avatar</p>
      <div className="grid grid-cols-11 gap-1.5">
        {AVATARS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onChange(emoji)}
            className={[
              'flex h-9 w-9 items-center justify-center rounded-lg text-xl transition-all',
              value === emoji
                ? 'bg-game-gold ring-2 ring-game-gold/60 scale-110'
                : 'bg-game-panel hover:bg-white/10 border border-white/10',
            ].join(' ')}
            aria-label={emoji}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
