import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AvatarPicker from '../components/ui/AvatarPicker';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Logo from '../components/ui/Logo';
import { useAuth } from '../hooks/useAuth';

export default function ProfilePage() {
  const { user, logout, updateProfile, refreshUser } = useAuth();

  useEffect(() => {
    refreshUser();
  }, []);

  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(user?.username ?? '');
  const [avatar, setAvatar] = useState(user?.avatar ?? '🎮');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const totalAnswers = (user?.totalCorrect ?? 0) + (user?.totalWrong ?? 0);
  const accuracy = totalAnswers > 0
    ? Math.round(((user?.totalCorrect ?? 0) / totalAnswers) * 100)
    : 0;
  const winRate = (user?.totalGames ?? 0) > 0
    ? Math.round(((user?.wins ?? 0) / (user?.totalGames ?? 1)) * 100)
    : 0;

  async function handleSave() {
    if (username.trim().length < 2) {
      setError('Username must be at least 2 characters');
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      await updateProfile({ username: username.trim(), avatar });
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError('Failed to save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel() {
    setUsername(user?.username ?? '');
    setAvatar(user?.avatar ?? '🎮');
    setEditing(false);
    setError('');
  }

  return (
    <div className="min-h-screen px-4 py-8" style={{ background: 'linear-gradient(135deg, #1a0533 0%, #16213e 50%, #0d1b4f 100%)' }}>
      <div className="mx-auto max-w-lg flex flex-col gap-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <Link to="/lobby">
            <button className="text-sm text-gray-400 hover:text-white transition-colors">
              ← Back to Lobby
            </button>
          </Link>
          <Logo size="sm" />
        </div>

        {/* Profile card */}
        <div className="rounded-2xl bg-game-panel border border-white/10 p-6 flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <div className="text-5xl select-none">{editing ? avatar : user?.avatar}</div>
            <div>
              <h1 className="text-2xl font-black text-white">{user?.username}</h1>
              {user?.email && (
                <p className="text-sm text-gray-400">{user.email}</p>
              )}
              {user?.isGuest && (
                <p className="text-xs text-amber-400 mt-1">Guest account — stats not saved</p>
              )}
            </div>
            {!user?.isGuest && !editing && (
              <button
                className="ml-auto text-sm text-game-gold hover:opacity-80 transition-opacity"
                onClick={() => setEditing(true)}
              >
                Edit
              </button>
            )}
          </div>

          {editing && (
            <div className="flex flex-col gap-4 border-t border-white/10 pt-4">
              <Input
                label="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={30}
                error={error}
              />
              <AvatarPicker value={avatar} onChange={setAvatar} />
              <div className="flex gap-3">
                <Button variant="ghost" fullWidth onClick={handleCancel}>
                  Cancel
                </Button>
                <Button variant="gold" fullWidth isLoading={isSaving} onClick={handleSave}>
                  Save Changes
                </Button>
              </div>
            </div>
          )}

          {saved && (
            <p className="text-center text-sm text-green-400 animate-fade-in">
              ✓ Profile updated!
            </p>
          )}
        </div>

        {/* Stats */}
        {!user?.isGuest && (
          <div className="rounded-2xl bg-game-panel border border-white/10 p-6">
            <p className="text-xs uppercase tracking-widest text-gray-400 mb-4">Your Stats</p>
            <div className="grid grid-cols-2 gap-3">
              <StatCard value={user?.totalGames ?? 0} label="Games Played" emoji="🎮" />
              <StatCard value={user?.wins ?? 0} label="Wins" emoji="🏆" />
              <StatCard value={user?.totalCorrect ?? 0} label="Correct Answers" emoji="✅" />
              <StatCard value={user?.totalWrong ?? 0} label="Wrong Answers" emoji="❌" />
              <StatCard value={`${accuracy}%`} label="Accuracy" emoji="🎯" />
              <StatCard value={`${winRate}%`} label="Win Rate" emoji="📈" />
            </div>
          </div>
        )}

        {/* Logout */}
        <Button variant="ghost" fullWidth onClick={logout}>
          Logout
        </Button>
      </div>
    </div>
  );
}

function StatCard({ value, label, emoji }: { value: number | string; label: string; emoji: string }) {
  return (
    <div className="rounded-xl bg-white/5 border border-white/10 p-4 flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <span className="text-xl">{emoji}</span>
        <span className="text-2xl font-black text-white">{value}</span>
      </div>
      <p className="text-xs text-gray-400">{label}</p>
    </div>
  );
}
