import type { Socket } from 'socket.io-client';
import { getSocket } from '../sockets/socket';
import { useAuth } from './useAuth';

/**
 * Returns the active socket instance, or null if the user is not authenticated
 * or the socket hasn't been initialised yet.
 *
 * The socket is created by AuthContext immediately after login/register/guest.
 * Components should treat null as "not ready" and avoid emitting events.
 */
export function useSocket(): Socket | null {
  const { token } = useAuth();
  if (!token) return null;
  try {
    return getSocket();
  } catch {
    return null;
  }
}
