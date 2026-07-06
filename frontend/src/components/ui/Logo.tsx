interface Props {
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: { text: 'text-2xl', emoji: 'text-xl' },
  md: { text: 'text-4xl', emoji: 'text-3xl' },
  lg: { text: 'text-6xl', emoji: 'text-5xl' },
};

export default function Logo({ size = 'md' }: Props) {
  const { text, emoji } = sizeMap[size];
  return (
    <div className={`flex items-center gap-2 font-black tracking-tight select-none ${text}`}>
      <span className={emoji}>🧠</span>
      <span className="text-game-gold">Quiz</span>
      <span className="text-white">Game</span>
    </div>
  );
}
