import { useNavigate, useParams } from 'react-router-dom';
import ChatPanel from '../components/game/ChatPanel';
import Leaderboard from '../components/game/Leaderboard';
import QuestionCard from '../components/game/QuestionCard';
import RoundReveal from '../components/game/RoundReveal';
import TimerBar from '../components/game/TimerBar';
import WinnerScreen from '../components/game/WinnerScreen';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Logo from '../components/ui/Logo';
import { useAuth } from '../hooks/useAuth';
import { useChat } from '../hooks/useChat';
import { useGame } from '../hooks/useGame';
import { useSocket } from '../hooks/useSocket';
import { SOCKET_EVENTS } from '../sockets/events';

const ANSWER_COLORS = ['bg-red-500/20 border-red-500/50', 'bg-blue-500/20 border-blue-500/50', 'bg-amber-500/20 border-amber-500/50', 'bg-green-500/20 border-green-500/50'];

export default function GamePage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    phase, question, selectedAnswer, timeLeft, roundResult, gameEnd, submitAnswer,
    isGamemaster, gamemasterId, gmCorrectAnswer, answeredCount, awaitingGmNext, isLastQuestion,
    gmSkip, gmSwap, gmNext,
  } = useGame(code);
  const { messages, floatingReactions, sendReaction, sendChat } = useChat();
  const socket = useSocket();

  const handleLeave = () => {
    socket?.emit(SOCKET_EVENTS.LEAVE_ROOM);
    navigate('/lobby', { replace: true });
  };

  if (phase === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: 'linear-gradient(135deg, #1a0533 0%, #16213e 50%, #0d1b4f 100%)' }}>
        <LoadingSpinner size="lg" label="Loading questions…" />
      </div>
    );
  }

  if (phase === 'finished' && gameEnd) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-10" style={{ background: 'linear-gradient(135deg, #1a0533 0%, #16213e 50%, #0d1b4f 100%)' }}>
        <div className="w-full max-w-md">
          <WinnerScreen gameEnd={gameEnd} myUserId={user?.id} onPlayAgain={() => navigate('/lobby', { replace: true })} />
        </div>
      </div>
    );
  }

  // ── Gamemaster view ───────────────────────────────────────────────────────
  if (isGamemaster) {
    return (
      <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, #1a0533 0%, #16213e 50%, #0d1b4f 100%)' }}>
        {floatingReactions.length > 0 && (
          <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
            {floatingReactions.map(r => (
              <div key={r.id} className="absolute bottom-24 animate-float-up select-none text-4xl" style={{ left: `${r.x}%` }}>{r.emoji}</div>
            ))}
          </div>
        )}

        <header className="px-4 py-3 border-b border-white/10 flex items-center gap-3 bg-black/20 backdrop-blur-sm">
          <Logo size="sm" />
          <span className="ml-2 text-xs font-bold text-amber-400 uppercase tracking-widest bg-amber-400/10 border border-amber-400/30 rounded-full px-3 py-1">🎙 Gamemaster</span>
          {question && <span className="text-xs text-gray-500 font-mono">Room {code} · Q{question.index + 1}/{question.total}</span>}
          <button onClick={handleLeave} className="ml-auto text-xs text-red-400 hover:text-red-300 transition-colors font-medium">Leave Game</button>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-4 py-6">
          <div className="flex flex-col lg:flex-row gap-4 w-full max-w-5xl">

            {/* Left — question + controls */}
            <section className="flex-1 flex flex-col gap-4">
              {question && (phase === 'question' || phase === 'locked') && (
                <TimerBar timeLeft={timeLeft} totalTime={question.timerSeconds} />
              )}

              {question && (
                <div className="rounded-2xl border border-amber-400/30 bg-amber-400/5 backdrop-blur-sm p-6">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs text-amber-400 uppercase tracking-widest">Question — Gamemaster View</span>
                    <span className="text-xs text-gray-500">{question.category} · {question.difficulty}</span>
                  </div>
                  <p className="text-xl font-bold text-white mt-3 mb-5 leading-snug">{question.question}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {question.answers.map((ans, i) => {
                      const isCorrect = gmCorrectAnswer && ans === gmCorrectAnswer;
                      return (
                        <div
                          key={i}
                          className={[
                            'rounded-xl border p-4 flex items-center gap-3 transition-all',
                            isCorrect
                              ? 'border-green-400 bg-green-500/25 ring-2 ring-green-400/40'
                              : ANSWER_COLORS[i] + ' border opacity-60',
                          ].join(' ')}
                        >
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${isCorrect ? 'bg-green-500 text-white' : 'bg-white/10 text-gray-300'}`}>
                            {['A','B','C','D'][i]}
                          </span>
                          <span className={`text-sm font-semibold ${isCorrect ? 'text-green-200' : 'text-gray-300'}`}>{ans}</span>
                          {isCorrect && <span className="ml-auto text-green-400 text-lg">✓</span>}
                        </div>
                      );
                    })}
                  </div>

                  {/* Player answered count */}
                  {phase === 'question' && (
                    <div className="mt-4 flex items-center gap-2 text-sm text-gray-400">
                      <span className="text-lg">👥</span>
                      <span>{answeredCount} player{answeredCount !== 1 ? 's' : ''} answered</span>
                    </div>
                  )}

                  {/* GM controls */}
                  {phase === 'question' && (
                    <div className="mt-4 flex gap-3">
                      <Button variant="ghost" onClick={gmSkip}>⏭ Skip Question</Button>
                      <Button variant="ghost" onClick={gmSwap}>🔄 Swap Question</Button>
                    </div>
                  )}

                  {/* Advance button — show whenever GM is in reveal phase */}
                  {phase === 'reveal' && (
                    <div className="mt-4">
                      <Button variant="gold" fullWidth onClick={gmNext}>
                        {isLastQuestion ? '🏆 Show Final Results' : '▶ Next Question'}
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {phase === 'reveal' && roundResult && (
                <div className="rounded-2xl border border-white/10 bg-game-panel/80 backdrop-blur-sm p-6">
                  <RoundReveal result={roundResult} myUserId={user?.id} />
                </div>
              )}
            </section>

            {/* Right — leaderboard + chat */}
            <aside className="lg:w-72 shrink-0 flex flex-col gap-3">
              {roundResult && <Leaderboard entries={roundResult.leaderboard} myUserId={user?.id} />}
              <ChatPanel messages={messages} onSendReaction={sendReaction} onSendChat={sendChat} gamemasterId={gamemasterId} />
            </aside>
          </div>
        </main>
      </div>
    );
  }

  // ── Regular player view ───────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, #1a0533 0%, #16213e 50%, #0d1b4f 100%)' }}>
      {floatingReactions.length > 0 && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
          {floatingReactions.map(r => (
            <div key={r.id} className="absolute bottom-24 animate-float-up select-none text-4xl" style={{ left: `${r.x}%` }}>{r.emoji}</div>
          ))}
        </div>
      )}

      <header className="px-4 py-3 border-b border-white/10 flex items-center gap-3 bg-black/20 backdrop-blur-sm">
        <Logo size="sm" />
        {question && <span className="text-xs text-gray-500 font-mono">Room {code}</span>}
        <button onClick={handleLeave} className="ml-auto text-xs text-red-400 hover:text-red-300 transition-colors font-medium">Leave Game</button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        <div className="flex flex-col lg:flex-row gap-4 w-full max-w-5xl">
          <section className="flex-1 flex flex-col gap-4">
            {question && (phase === 'question' || phase === 'locked') && (
              <TimerBar timeLeft={timeLeft} totalTime={question.timerSeconds} />
            )}

            {question && (
              <div className="rounded-2xl border border-white/10 bg-game-panel/80 backdrop-blur-sm p-6">
                <QuestionCard
                  question={question}
                  selectedAnswer={selectedAnswer}
                  correctAnswer={phase === 'reveal' ? roundResult?.correctAnswer : undefined}
                  phase={phase === 'reveal' ? 'reveal' : phase === 'locked' ? 'locked' : 'question'}
                  onAnswer={submitAnswer}
                />
              </div>
            )}

            {phase === 'reveal' && roundResult && (
              <div className="rounded-2xl border border-white/10 bg-game-panel/80 backdrop-blur-sm p-6">
                <RoundReveal result={roundResult} myUserId={user?.id} />
              </div>
            )}
          </section>

          <aside className="lg:w-72 shrink-0 flex flex-col gap-3">
            {roundResult && <Leaderboard entries={roundResult.leaderboard} myUserId={user?.id} />}
            <ChatPanel messages={messages} onSendReaction={sendReaction} onSendChat={sendChat} gamemasterId={gamemasterId} />
          </aside>
        </div>
      </main>
    </div>
  );
}
