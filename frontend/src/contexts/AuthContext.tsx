import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import authService, {
  type GuestPayload,
  type LoginPayload,
  type ProfileUpdatePayload,
  type RegisterPayload,
} from '../services/authService';
import { disconnectSocket, initSocket } from '../sockets/socket';
import type { User } from '../types';

const TOKEN_KEY = 'quizgame_token';

// ── Shape ─────────────────────────────────────────────────────────────────────

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  register: (data: RegisterPayload) => Promise<void>;
  login: (data: LoginPayload) => Promise<void>;
  loginAsGuest: (data: GuestPayload) => Promise<void>;
  logout: () => void;
  updateProfile: (data: ProfileUpdatePayload) => Promise<void>;
  refreshUser: () => Promise<void>;
}

// ── Context ───────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  // On mount, restore session from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(TOKEN_KEY);
    if (stored) {
      setToken(stored);
      initSocket(stored);  // restore socket before fetching /me
      authService
        .me()
        .then(setUser)
        .catch(() => {
          // Token expired or invalid — clear it silently
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const persist = useCallback((tok: string, u: User) => {
    localStorage.setItem(TOKEN_KEY, tok);
    setToken(tok);
    setUser(u);
    initSocket(tok);  // establish socket connection immediately after auth
  }, []);

  const register = useCallback(
    async (data: RegisterPayload) => {
      const res = await authService.register(data);
      persist(res.accessToken, res.user);
      navigate('/lobby', { replace: true });
    },
    [persist, navigate],
  );

  const login = useCallback(
    async (data: LoginPayload) => {
      const res = await authService.login(data);
      persist(res.accessToken, res.user);
      navigate('/lobby', { replace: true });
    },
    [persist, navigate],
  );

  const loginAsGuest = useCallback(
    async (data: GuestPayload) => {
      const res = await authService.guest(data);
      persist(res.accessToken, res.user);
      navigate('/lobby', { replace: true });
    },
    [persist, navigate],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    disconnectSocket();
    navigate('/', { replace: true });
  }, [navigate]);

  const updateProfile = useCallback(async (data: ProfileUpdatePayload) => {
    const updated = await authService.updateProfile(data);
    setUser(updated);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const fresh = await authService.getProfile();
      setUser(fresh);
    } catch {
      // keep stale data if fetch fails
    }
  }, []);

  const value = useMemo(
    () => ({ user, token, isLoading, register, login, loginAsGuest, logout, updateProfile, refreshUser }),
    [user, token, isLoading, register, login, loginAsGuest, logout, updateProfile, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used inside <AuthProvider>');
  return ctx;
}
