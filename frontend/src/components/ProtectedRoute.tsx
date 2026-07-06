import { Navigate, Outlet } from 'react-router-dom';
import LoadingSpinner from './ui/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';

export default function ProtectedRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-game-darker">
        <LoadingSpinner size="lg" label="Loading…" />
      </div>
    );
  }

  return user ? <Outlet /> : <Navigate to="/" replace />;
}
