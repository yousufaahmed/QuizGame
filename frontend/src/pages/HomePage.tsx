import { useState } from 'react';
import { Link } from 'react-router-dom';
import AvatarPicker from '../components/ui/AvatarPicker';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Logo from '../components/ui/Logo';
import { useAuth } from '../hooks/useAuth';

type Mode = 'idle' | 'guest';

export default function HomePage() {
  const { loginAsGuest } = useAuth();
  const [mode, setMode] = useState<Mode>('idle');
  const [username, setUsername] = useState('');
  const [avatar, setAvatar] = useState('🎮');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleGuest(e: React.FormEvent) {
    e.preventDefault();
    if (username.trim().length < 2) {
      setError('Nickname must be at least 2 characters');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      await loginAsGuest({ username: username.trim(), avatar });
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #1a0533 0%, #16213e 50%, #0d1b4f 100%)' }}
    >
      {/* Decorative glowing blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-purple-700/25 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-blue-700/25 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-game-gold/5 blur-3xl" />
      </div>

      {/* Hero */}
      <div className="relative mb-10 text-center animate-slide-up">
        <Logo size="lg" />
        <p className="mt-3 text-lg text-gray-400">Real-time multiplayer trivia battles</p>
      </div>

      {/* Card */}
      <div className="relative w-full max-w-sm rounded-2xl bg-game-panel/80 backdrop-blur-sm border border-white/10 p-8 shadow-2xl animate-slide-up">
        {mode === 'idle' ? (
          <div className="flex flex-col gap-3">
            <Button variant="gold" size="lg" fullWidth onClick={() => setMode('guest')}>
              ▶ Play as Guest
            </Button>

            <div className="my-1 flex items-center gap-3 text-gray-500 text-sm">
              <div className="flex-1 border-t border-white/10" />
              or sign in
              <div className="flex-1 border-t border-white/10" />
            </div>

            <Link to="/login">
              <Button variant="primary" size="lg" fullWidth>
                Login
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="ghost" size="lg" fullWidth>
                Create Account
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleGuest} className="flex flex-col gap-5">
            <div>
              <h2 className="text-xl font-bold text-white">Quick Play</h2>
              <p className="text-sm text-gray-400">No account needed</p>
            </div>

            <Input
              label="Nickname"
              placeholder="Enter your nickname"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
              maxLength={30}
              error={error}
            />

            <AvatarPicker value={avatar} onChange={setAvatar} />

            <div className="flex gap-3">
              <Button
                type="button"
                variant="ghost"
                fullWidth
                onClick={() => { setMode('idle'); setError(''); }}
              >
                Back
              </Button>
              <Button type="submit" variant="gold" fullWidth isLoading={isLoading}>
                Let's Play!
              </Button>
            </div>
          </form>
        )}
      </div>

      <p className="relative mt-8 text-xs text-gray-600">
        Compete live with friends — who knows the most?
      </p>
    </div>
  );
}
