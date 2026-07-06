/**
 * Axios instance pre-configured for the QuizGame REST API.
 *
 * - Base URL from VITE_API_URL env var (defaults to localhost:8000)
 * - Automatically attaches JWT from localStorage on every request
 * - Redirects to /login on 401 (token expired / not present)
 */

import axios, { type AxiosInstance } from 'axios'

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

const api: AxiosInstance = axios.create({
  baseURL: `${API_BASE}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10_000,
})

// ── Request interceptor — attach bearer token ─────────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('quizgame_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ── Response interceptor — handle auth errors globally ───────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('quizgame_token')
      // Only redirect if not already on auth pages
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api
