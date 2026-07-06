import type { GameQuestion } from '../../types';

interface Props {
  question: GameQuestion;
  selectedAnswer: string | null;
  correctAnswer?: string;   // only present in reveal phase
  phase: 'question' | 'locked' | 'reveal';
  onAnswer: (answer: string) => void;
}

// Kahoot-inspired per-index colors
const ANSWER_COLORS = [
  { bg: 'bg-red-600/20', border: 'border-red-500/60', hover: 'hover:bg-red-600/35 hover:border-red-400', badge: 'bg-red-600/50 text-red-200' },
  { bg: 'bg-blue-600/20', border: 'border-blue-500/60', hover: 'hover:bg-blue-600/35 hover:border-blue-400', badge: 'bg-blue-600/50 text-blue-200' },
  { bg: 'bg-amber-600/20', border: 'border-amber-500/60', hover: 'hover:bg-amber-600/35 hover:border-amber-400', badge: 'bg-amber-600/50 text-amber-200' },
  { bg: 'bg-green-600/20', border: 'border-green-500/60', hover: 'hover:bg-green-600/35 hover:border-green-400', badge: 'bg-green-600/50 text-green-200' },
];

const LABELS = ['A', 'B', 'C', 'D'];

function getAnswerClass(
  answer: string,
  index: number,
  selected: string | null,
  correct: string | undefined,
  phase: Props['phase'],
): { btn: string; badge: string } {
  const base = 'w-full text-left px-4 py-3.5 rounded-xl border text-sm font-semibold transition-all duration-200 flex items-center gap-3 ';
  const color = ANSWER_COLORS[index % ANSWER_COLORS.length];

  if (phase === 'reveal' && correct) {
    if (answer === correct) {
      return {
        btn: base + 'bg-green-500/25 border-green-400 text-white ring-2 ring-green-400/30',
        badge: 'bg-green-500/50 text-green-100',
      };
    }
    if (answer === selected) {
      return {
        btn: base + 'bg-red-500/20 border-red-400/60 text-red-300',
        badge: 'bg-red-500/40 text-red-200',
      };
    }
    return {
      btn: base + 'bg-white/3 border-white/10 text-gray-600 cursor-default',
      badge: 'bg-white/10 text-gray-600',
    };
  }

  if (phase === 'locked') {
    if (answer === selected) {
      return {
        btn: base + 'bg-game-gold/20 border-game-gold text-game-gold cursor-default ring-2 ring-game-gold/20',
        badge: 'bg-game-gold/40 text-game-gold',
      };
    }
    return {
      btn: base + 'bg-white/5 border-white/10 text-gray-500 cursor-default',
      badge: 'bg-white/10 text-gray-600',
    };
  }

  // question phase — interactive
  if (answer === selected) {
    return {
      btn: base + 'bg-game-gold/20 border-game-gold text-white ring-2 ring-game-gold/20 scale-[1.01]',
      badge: 'bg-game-gold/40 text-game-gold',
    };
  }
  return {
    btn: base + color.bg + ' ' + color.border + ' text-white cursor-pointer ' + color.hover + ' active:scale-[0.98]',
    badge: color.badge,
  };
}

export default function QuestionCard({ question, selectedAnswer, correctAnswer, phase, onAnswer }: Props) {
  return (
    <div className="flex flex-col gap-5">
      {/* Meta */}
      <div className="flex gap-2 text-xs text-gray-500 flex-wrap">
        <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
          {question.category}
        </span>
        <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 capitalize">
          {question.difficulty}
        </span>
        <span className="ml-auto text-gray-400 font-mono font-bold text-sm">
          {question.index + 1} / {question.total}
        </span>
      </div>

      {/* Question text */}
      <p className="text-xl font-bold text-white leading-snug">
        {question.question}
      </p>

      {/* Answer buttons — 2 column grid for Kahoot feel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {question.answers.map((answer, i) => {
          const { btn, badge } = getAnswerClass(answer, i, selectedAnswer, correctAnswer, phase);
          return (
            <button
              key={answer}
              disabled={phase !== 'question'}
              onClick={() => onAnswer(answer)}
              className={btn}
            >
              <span className={`shrink-0 w-6 h-6 rounded-md flex items-center justify-center text-xs font-black ${badge}`}>
                {LABELS[i]}
              </span>
              <span className="leading-snug text-left">{answer}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
