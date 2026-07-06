import { useEffect, useRef, useState } from 'react';
import questionService from '../../services/questionService';
import type { Difficulty, GameSettings, QuestionSource } from '../../types';

interface Props {
  settings: GameSettings;
  onUpdate: (s: Partial<GameSettings>) => void;
}

const CATEGORIES = [
  { value: null,                label: 'Any category' },
  { value: 'General Knowledge', label: 'General Knowledge' },
  { value: 'Science & Nature',  label: 'Science & Nature' },
  { value: 'History',           label: 'History' },
  { value: 'Geography',         label: 'Geography' },
  { value: 'Sports',            label: 'Sports' },
  { value: 'Entertainment',     label: 'Entertainment' },
  { value: 'Technology',        label: 'Technology' },
];

const DIFFICULTIES = [
  { value: null,     label: 'Any difficulty' },
  { value: 'easy',   label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard',   label: 'Hard' },
];

const BASE_QUESTION_SOURCES: { value: QuestionSource; label: string; desc: string }[] = [
  { value: 'seeded', label: '🗄 Trivia Bank',    desc: '80+ built-in questions' },
  { value: 'custom', label: '✏️ Custom Only',     desc: 'Your created questions' },
  { value: 'mixed',  label: '🔀 Mix',             desc: 'Both combined' },
];

export default function GameSettingsPanel({ settings, onUpdate }: Props) {
  const [customCount, setCustomCount] = useState<number | null>(null);
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  useEffect(() => {
    if (settings.questionSource !== 'custom') {
      setCustomCount(null);
      return;
    }
    let cancelled = false;
    questionService.list({ source: 'custom' })
      .then(qs => {
        if (cancelled) return;
        const n = qs.length;
        setCustomCount(n);
        if (n > 0 && settings.questionCount > n) {
          onUpdateRef.current({ questionCount: n });
        }
      })
      .catch(() => { if (!cancelled) setCustomCount(null); });
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.questionSource]);

  function field(label: string, child: React.ReactNode) {
    return (
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm text-gray-300 shrink-0">{label}</span>
        {child}
      </div>
    );
  }

  function toggle(value: boolean, onChange: () => void) {
    return (
      <button
        onClick={onChange}
        className={['relative inline-flex h-6 w-11 items-center rounded-full transition-colors', value ? 'bg-game-gold' : 'bg-white/20'].join(' ')}
      >
        <span className={['inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform', value ? 'translate-x-6' : 'translate-x-1'].join(' ')} />
      </button>
    );
  }

  const selectClass =
    'rounded-lg bg-game-darker border border-white/20 px-2 py-1 text-sm text-white focus:border-game-gold focus:outline-none';

  return (
    <div className="rounded-xl bg-game-panel border border-white/10 p-4 flex flex-col gap-4">
      <p className="text-xs uppercase tracking-widest text-gray-400">Game Settings</p>

      {/* Question source picker */}
      <div>
        <p className="text-xs text-gray-400 mb-2">Question Source</p>
        <div className="grid grid-cols-3 gap-2">
          {BASE_QUESTION_SOURCES.map((s) => {
            const desc = s.value === 'custom' && customCount !== null
              ? `${customCount} available`
              : s.desc;
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => onUpdate({ questionSource: s.value })}
                className={[
                  'rounded-xl border p-2 text-center transition-all',
                  settings.questionSource === s.value
                    ? 'border-game-gold bg-game-gold/10 ring-1 ring-game-gold/30'
                    : 'border-white/10 bg-white/5 hover:border-white/20',
                ].join(' ')}
              >
                <div className="text-xs font-bold text-white leading-tight">{s.label}</div>
                <div className="text-xs text-gray-500 mt-0.5 leading-tight">{desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-white/10 pt-3">
        {field(
          'Questions',
          settings.questionSource === 'custom' && customCount !== null ? (
            customCount === 0 ? (
              <span className="text-xs text-red-400 font-medium">No custom questions yet</span>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  value={Math.min(settings.questionCount, customCount)}
                  onChange={(e) => onUpdate({ questionCount: Number(e.target.value) })}
                  className={selectClass}
                >
                  {Array.from({ length: customCount }, (_, i) => i + 1)
                    .filter(n => n === customCount || [5, 10, 15, 20].includes(n))
                    .map(n => <option key={n} value={n}>{n}</option>)}
                </select>
                <span className="text-xs text-gray-500">{customCount} available</span>
              </div>
            )
          ) : (
            <select value={settings.questionCount} onChange={(e) => onUpdate({ questionCount: Number(e.target.value) })} className={selectClass}>
              {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          ),
        )}

        {field(
          'Timer',
          <select value={settings.timerSeconds} onChange={(e) => onUpdate({ timerSeconds: Number(e.target.value) })} className={selectClass}>
            {[10, 15, 20, 30, 45, 60].map((n) => <option key={n} value={n}>{n}s</option>)}
          </select>,
        )}

        {field(
          'Category',
          <select
            value={settings.category ?? ''}
            onChange={(e) => onUpdate({ category: e.target.value === '' ? null : e.target.value })}
            className={selectClass}
          >
            {CATEGORIES.map((c) => <option key={String(c.value)} value={c.value ?? ''}>{c.label}</option>)}
          </select>,
        )}

        {field(
          'Difficulty',
          <select
            value={settings.difficulty ?? ''}
            onChange={(e) => onUpdate({ difficulty: e.target.value === '' ? null : e.target.value as Difficulty })}
            className={selectClass}
          >
            {DIFFICULTIES.map((d) => <option key={String(d.value)} value={d.value ?? ''}>{d.label}</option>)}
          </select>,
        )}

        {field('Max players',
          <select value={settings.maxPlayers} onChange={(e) => onUpdate({ maxPlayers: Number(e.target.value) })} className={selectClass}>
            {[2, 3, 4, 5, 6, 8, 10, 15, 20].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>,
        )}

        {field('Allow guests', toggle(settings.allowGuests, () => onUpdate({ allowGuests: !settings.allowGuests })))}
      </div>

      {/* Gamemaster mode */}
      <div className="border-t border-white/10 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-gray-300 font-medium">🎙 Gamemaster Mode</p>
            <p className="text-xs text-gray-500 mt-0.5">You host the game — see answers, skip or swap questions, control the pace.</p>
          </div>
          {toggle(settings.gamemasterMode, () => onUpdate({ gamemasterMode: !settings.gamemasterMode }))}
        </div>
      </div>
    </div>
  );
}
