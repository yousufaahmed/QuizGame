import { useState } from 'react';
import { Link } from 'react-router-dom';
import AvatarPicker from '../components/ui/AvatarPicker';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Logo from '../components/ui/Logo';
import { useAuth } from '../hooks/useAuth';

export default function RegisterPage() {
  const { register } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState('🎮');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (username.trim().length < 2) e.username = 'At least 2 characters';
    if (!email.includes('@')) e.email = 'Enter a valid email address';
    if (password.length < 8) e.password = 'At least 8 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      await register({ username: username.trim(), email, password, avatar });
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setErrors({ form: detail ?? 'Registration failed. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 py-10 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #1a0533 0%, #16213e 50%, #0d1b4f 100%)' }}
    >
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-purple-700/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-blue-700/20 blur-3xl" />
      </div>

      <div className="relative mb-8">
        <Link to="/"><Logo size="md" /></Link>
      </div>

      <div className="relative w-full max-w-md rounded-2xl bg-game-panel/80 backdrop-blur-sm border border-white/10 p-8 shadow-2xl">
        <h2 className="mb-6 text-2xl font-bold text-white">Create account</h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Username"
            placeholder="YourName"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={30}
            error={errors.username}
            autoComplete="username"
          />
          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            autoComplete="email"
          />
          <Input
            label="Password"
            type="password"
            placeholder="Min. 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            autoComplete="new-password"
          />

          <AvatarPicker value={avatar} onChange={setAvatar} />

          {errors.form && (
            <p className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-400">
              {errors.form}
            </p>
          )}

          <Button type="submit" variant="gold" size="lg" fullWidth isLoading={isLoading}>
            Create Account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link to="/login" className="text-game-gold hover:underline">
            Login
          </Link>
          {' · '}
          <Link to="/" className="text-game-gold hover:underline">
            Play as Guest
          </Link>
        </p>
      </div>
    </div>
  );
}
