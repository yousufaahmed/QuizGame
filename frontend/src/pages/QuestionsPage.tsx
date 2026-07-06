import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Logo from '../components/ui/Logo';
import { useAuth } from '../hooks/useAuth';
import questionService, { CATEGORIES } from '../services/questionService';
import type { Question } from '../types';

function parseCSV(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter(line => line.trim())
    .map(line => {
      const cols: string[] = [];
      let cur = '';
      let inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
          else inQ = !inQ;
        } else if ((ch === ',' || ch === '\t') && !inQ) {
          cols.push(cur.trim()); cur = '';
        } else {
          cur += ch;
        }
      }
      cols.push(cur.trim());
      return cols;
    });
}

type Tab = 'browse' | 'create';

const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

export default function QuestionsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('browse');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterSource, setFilterSource] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterDifficulty, setFilterDifficulty] = useState<string>('');

  // Create form state
  const [form, setForm] = useState({
    questionText: '',
    correctAnswer: '',
    wrong1: '',
    wrong2: '',
    wrong3: '',
    category: 'General Knowledge',
    difficulty: 'medium',
  });
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  // Import state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; failed: number } | null>(null);

  async function loadQuestions() {
    setIsLoading(true);
    try {
      const data = await questionService.list({
        source: filterSource || undefined,
        category: filterCategory || undefined,
        difficulty: filterDifficulty || undefined,
      });
      setQuestions(data);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => { loadQuestions(); }, [filterSource, filterCategory, filterDifficulty]);

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    if (user?.isGuest) return;
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setIsImporting(true);
    setImportResult(null);

    try {
      const text = await file.text();
      const rows = parseCSV(text);

      // Skip header row if it looks like a header
      const dataRows = rows.filter((row, i) => {
        if (i === 0) {
          const first = (row[0] || '').toLowerCase();
          return !['question', 'q', '#'].includes(first);
        }
        return true;
      });

      let imported = 0;
      let failed = 0;

      for (const row of dataRows) {
        const [q, correct, w1, w2, w3, cat, diff] = row;
        if (!q || !correct || !w1 || !w2 || !w3) { failed++; continue; }
        const category = CATEGORIES.includes(cat as typeof CATEGORIES[number]) ? cat : 'General Knowledge';
        const difficulty = ['easy', 'medium', 'hard'].includes((diff || '').toLowerCase()) ? diff.toLowerCase() : 'medium';
        try {
          await questionService.create({ questionText: q, correctAnswer: correct, wrongAnswers: [w1, w2, w3], category, difficulty });
          imported++;
        } catch { failed++; }
      }

      setImportResult({ imported, failed });
      if (imported > 0) loadQuestions();
    } catch {
      setImportResult({ imported: 0, failed: -1 });
    } finally {
      setIsImporting(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (user?.isGuest) {
      setFormError('Log in to a registered account to create custom questions.');
      return;
    }
    if (!form.questionText.trim() || !form.correctAnswer.trim() || !form.wrong1.trim() || !form.wrong2.trim() || !form.wrong3.trim()) {
      setFormError('All fields are required.');
      return;
    }
    setFormError('');
    setIsSaving(true);
    try {
      await questionService.create({
        questionText: form.questionText.trim(),
        correctAnswer: form.correctAnswer.trim(),
        wrongAnswers: [form.wrong1.trim(), form.wrong2.trim(), form.wrong3.trim()],
        category: form.category,
        difficulty: form.difficulty,
      });
      setForm({ questionText: '', correctAnswer: '', wrong1: '', wrong2: '', wrong3: '', category: 'General Knowledge', difficulty: 'medium' });
      setSavedMsg('Question created!');
      setTimeout(() => setSavedMsg(''), 2500);
      if (tab === 'browse') loadQuestions();
    } catch {
      setFormError('Failed to create question. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await questionService.remove(id);
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  }

  const selectClass = 'rounded-lg bg-black/30 border border-white/20 px-2 py-1.5 text-sm text-white focus:border-game-gold focus:outline-none';

  return (
    <div className="min-h-screen px-4 py-8" style={{ background: 'linear-gradient(135deg, #1a0533 0%, #16213e 50%, #0d1b4f 100%)' }}>
      <div className="mx-auto max-w-3xl flex flex-col gap-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <Link to="/lobby">
            <button className="text-sm text-gray-400 hover:text-white transition-colors">← Back to Lobby</button>
          </Link>
          <Logo size="sm" />
        </div>

        <div>
          <h1 className="text-3xl font-black text-white">Question Bank</h1>
          <p className="text-sm text-gray-400 mt-1">{questions.length} questions total</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-white/10 pb-0">
          {(['browse', 'create'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={[
                'px-4 py-2 text-sm font-semibold capitalize rounded-t-lg transition-colors',
                tab === t ? 'bg-game-panel border border-white/10 border-b-0 text-white' : 'text-gray-400 hover:text-white',
              ].join(' ')}
            >
              {t === 'browse' ? '📚 Browse' : '✏️ Create'}
            </button>
          ))}
        </div>

        {/* Browse tab */}
        {tab === 'browse' && (
          <div className="flex flex-col gap-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-2 bg-game-panel/80 backdrop-blur-sm border border-white/10 rounded-xl p-3">
              <select value={filterSource} onChange={(e) => setFilterSource(e.target.value)} className={selectClass}>
                <option value="">All sources</option>
                <option value="seeded">Built-in</option>
                <option value="custom">Custom</option>
              </select>
              <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className={selectClass}>
                <option value="">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={filterDifficulty} onChange={(e) => setFilterDifficulty(e.target.value)} className={selectClass}>
                <option value="">All difficulties</option>
                {DIFFICULTIES.map((d) => <option key={d} value={d} className="capitalize">{d}</option>)}
              </select>
            </div>

            {isLoading ? (
              <div className="text-center py-10 text-gray-400">Loading…</div>
            ) : questions.length === 0 ? (
              <div className="text-center py-10 text-gray-400">No questions match these filters.</div>
            ) : (
              <div className="flex flex-col gap-3">
                {questions.map((q) => (
                  <div key={q.id} className="rounded-xl bg-game-panel/80 border border-white/10 p-4 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-white leading-snug">{q.questionText}</p>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs rounded-full px-2 py-0.5 ${q.difficulty === 'easy' ? 'bg-green-500/20 text-green-300' : q.difficulty === 'medium' ? 'bg-amber-500/20 text-amber-300' : 'bg-red-500/20 text-red-300'}`}>
                          {q.difficulty}
                        </span>
                        {q.source === 'custom' && q.createdBy === user?.id && (
                          <button onClick={() => handleDelete(q.id)} className="text-xs text-red-400 hover:text-red-300 transition-colors">✕</button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 mt-1">
                      <div className="rounded-lg bg-green-500/15 border border-green-500/30 px-2 py-1 text-xs text-green-300">✓ {q.correctAnswer}</div>
                      {q.wrongAnswers.map((w, i) => (
                        <div key={i} className="rounded-lg bg-white/5 border border-white/10 px-2 py-1 text-xs text-gray-400">✗ {w}</div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-gray-500">{q.category}</span>
                      <span className="text-xs text-gray-600">·</span>
                      <span className="text-xs text-gray-600">{q.source === 'seeded' ? 'Built-in' : 'Custom'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Create tab */}
        {tab === 'create' && (
          <>
          {/* File import */}
          <div className="bg-game-panel/80 backdrop-blur-sm border border-white/10 rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-white">📥 Import from file</p>
                <p className="text-xs text-gray-500 mt-0.5">CSV file — one question per row</p>
              </div>
              <Button variant="ghost" onClick={() => fileInputRef.current?.click()} isLoading={isImporting} disabled={user?.isGuest}>
                Choose file
              </Button>
              <input ref={fileInputRef} type="file" accept=".csv,.tsv,.txt" className="hidden" onChange={handleImportFile} />
            </div>
            <div className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-xs text-gray-400 font-mono leading-relaxed">
              Columns: Question, Correct Answer, Wrong 1, Wrong 2, Wrong 3, Category*, Difficulty*<br/>
              * optional — defaults to "General Knowledge" / "medium"<br/>
              Export as CSV from Google Sheets or Excel (File → Download → CSV)
            </div>
            {importResult && (
              <p className={`text-sm ${importResult.failed === -1 ? 'text-red-400' : importResult.imported > 0 ? 'text-green-400' : 'text-amber-400'}`}>
                {importResult.failed === -1
                  ? 'Could not read file. Make sure it is a valid CSV.'
                  : `✓ Imported ${importResult.imported} question${importResult.imported !== 1 ? 's' : ''}${importResult.failed > 0 ? ` · ${importResult.failed} row${importResult.failed !== 1 ? 's' : ''} skipped` : ''}`}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 border-t border-white/10" />
            <span className="text-xs text-gray-600">or add manually</span>
            <div className="flex-1 border-t border-white/10" />
          </div>

          <form onSubmit={handleCreate} className="bg-game-panel/80 backdrop-blur-sm border border-white/10 rounded-2xl p-6 flex flex-col gap-4">
            {user?.isGuest && (
              <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-sm text-amber-300">
                Log in to a registered account to create custom questions.
              </div>
            )}

            <Input
              label="Question"
              placeholder="e.g. What is the capital of Canada?"
              value={form.questionText}
              onChange={(e) => setForm({ ...form, questionText: e.target.value })}
              maxLength={500}
            />

            <Input
              label="Correct Answer"
              placeholder="e.g. Ottawa"
              value={form.correctAnswer}
              onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })}
              maxLength={200}
            />

            <div className="flex flex-col gap-2">
              <label className="text-sm text-gray-300">Wrong Answers (exactly 3)</label>
              {(['wrong1', 'wrong2', 'wrong3'] as const).map((k, i) => (
                <Input
                  key={k}
                  placeholder={`Wrong answer ${i + 1}`}
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  maxLength={200}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-gray-300 block mb-1">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={selectClass + ' w-full'}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-300 block mb-1">Difficulty</label>
                <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className={selectClass + ' w-full'}>
                  {DIFFICULTIES.map((d) => <option key={d} value={d} className="capitalize">{d}</option>)}
                </select>
              </div>
            </div>

            {formError && <p className="text-sm text-red-400">{formError}</p>}
            {savedMsg && <p className="text-sm text-green-400">✓ {savedMsg}</p>}

            <Button type="submit" variant="gold" fullWidth isLoading={isSaving} disabled={user?.isGuest}>
              Add Question
            </Button>
          </form>
          </>
        )}
      </div>
    </div>
  );
}
