/**
 * Socket.io client singleton.
 *
 * Usage:
 *   initSocket(token)     — called once after login / guest token received
 *   getSocket()           — anywhere else in the app
 *   disconnectSocket()    — on logout or intentional leave
 */

import { io, type Socket } from 'socket.io-client'

const WS_URL = import.meta.env.VITE_WS_URL ?? 'http://localhost:8000'

let socket: Socket | null = null

/**
 * Returns the active socket. Throws if called before initSocket().
 */
export function getSocket(): Socket {
  if (!socket) {
    throw new Error('Socket not initialised — call initSocket(token) first.')
  }
  return socket
}

/**
 * Creates (or reuses) the socket connection.
 * The JWT is passed via the `auth` handshake so it's never in the URL.
 * If an existing socket was opened with a different token (e.g. a registered
 * user logging in after a guest session), disconnect it first so the backend
 * session reflects the correct user_id for the new user.
 */
export function initSocket(token: string): Socket {
  const existingToken = (socket?.auth as { token?: string } | undefined)?.token
  if (socket && existingToken === token) {
    return socket
  }
  if (socket) {
    socket.disconnect()
    socket = null
  }

  socket = io(WS_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1_000,
    reconnectionDelayMax: 5_000,
    timeout: 10_000,
  })

  socket.on('connect', () => {
    // eslint-disable-next-line no-console
    console.info('[Socket] Connected — sid:', socket?.id)
  })

  socket.on('disconnect', (reason) => {
    console.warn('[Socket] Disconnected —', reason)
  })

  socket.on('connect_error', (err) => {
    console.error('[Socket] Connection error —', err.message)
  })

  return socket
}

/**
 * Gracefully closes the socket and removes the singleton reference.
 */
export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}
