import { Route, Routes } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import LobbyPage from './pages/LobbyPage'
import RoomPage from './pages/RoomPage'
import GamePage from './pages/GamePage'
import ProfilePage from './pages/ProfilePage'
import QuestionsPage from './pages/QuestionsPage'

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected — requires a valid JWT */}
        <Route element={<ProtectedRoute />}>
          <Route path="/lobby" element={<LobbyPage />} />
          <Route path="/room/:code" element={<RoomPage />} />
          <Route path="/game/:code" element={<GamePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/questions" element={<QuestionsPage />} />
        </Route>

        {/* 404 fallback */}
        <Route
          path="*"
          element={
            <div className="flex min-h-screen items-center justify-center bg-game-darker">
              <div className="text-center">
                <p className="text-6xl font-black text-game-gold">404</p>
                <p className="mt-2 text-gray-400">Page not found</p>
              </div>
            </div>
          }
        />
      </Routes>
    </AuthProvider>
  )
}

export default App
