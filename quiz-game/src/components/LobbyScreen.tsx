import React, { useState, useEffect } from 'react';
import socketService from '../services/socketService';
import { GameSettings } from '../types/game';

interface LobbyScreenProps {
  onCreateGame: (gameData: { gameId: string; hostId: string }) => void;
  onJoinGame: (gameData: { gameId: string; playerId: string }) => void;
}

const LobbyScreen: React.FC<LobbyScreenProps> = ({ onCreateGame, onJoinGame }) => {
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [hostName, setHostName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [gameCode, setGameCode] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('male-1');
  const [error, setError] = useState('');
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected'>('disconnected');

  // Check connection status
  useEffect(() => {
    const checkConnection = () => {
      const isConnected = socketService.isConnected();
      setConnectionStatus(isConnected ? 'connected' : 'disconnected');
    };

    checkConnection();
    const interval = setInterval(checkConnection, 1000);
    return () => clearInterval(interval);
  }, []);

  const defaultSettings: GameSettings = {
    maxPlayers: 8,
    timePerQuestion: 30,
    enableLifelines: true,
    customQuestions: false
  };

  const handleCreateGame = async () => {
    if (!hostName.trim()) {
      setError('Please enter your name');
      return;
    }

    setIsCreating(true);
    setError('');

    try {
      console.log('Creating game...');
      const gameData = await socketService.createGame(hostName, defaultSettings);
      console.log('Game created successfully:', gameData);
      onCreateGame(gameData);
    } catch (error) {
      console.error('Error creating game:', error);
      setError(error instanceof Error ? error.message : 'Failed to create game');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinGame = async () => {
    if (!playerName.trim()) {
      setError('Please enter your name');
      return;
    }

    if (!gameCode.trim()) {
      setError('Please enter a game code');
      return;
    }

    setIsJoining(true);
    setError('');

    try {
      const gameData = await socketService.joinGame(gameCode, playerName, selectedAvatar);
      onJoinGame({ gameId: gameCode, playerId: gameData.playerId });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to join game');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="min-h-screen bg-game-dark flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-6xl font-bold text-millionaire-gold mb-4">
            🎯 Millionaire Game
          </h1>
          <p className="text-xl text-gray-300">
            Who Wants to Be a Millionaire - Multiplayer Edition
          </p>
          
          {/* Connection Status */}
          <div className="mt-4 flex items-center justify-center gap-2">
            <div className={`w-3 h-3 rounded-full ${
              connectionStatus === 'connected' ? 'bg-green-500' : 'bg-red-500'
            }`}></div>
            <span className={`text-sm ${
              connectionStatus === 'connected' ? 'text-green-400' : 'text-red-400'
            }`}>
              {connectionStatus === 'connected' ? 'Connected to Server' : 'Disconnected from Server'}
            </span>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Create Game Section */}
          <div className="card">
            <h2 className="text-2xl font-bold text-millionaire-gold mb-6 text-center">
              🎮 Host a Game
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Your Name
                </label>
                <input
                  type="text"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  placeholder="Enter your name"
                  className="input-field w-full"
                  maxLength={20}
                />
              </div>

              <button
                onClick={handleCreateGame}
                disabled={isCreating || connectionStatus === 'disconnected'}
                className={`w-full ${
                  connectionStatus === 'disconnected' 
                    ? 'btn-disabled' 
                    : isCreating 
                      ? 'btn-primary opacity-75' 
                      : 'btn-primary'
                }`}
              >
                {connectionStatus === 'disconnected' 
                  ? 'Not Connected' 
                  : isCreating 
                    ? 'Creating Game...' 
                    : 'Create New Game'
                }
              </button>
            </div>
          </div>

          {/* Join Game Section */}
          <div className="card">
            <h2 className="text-2xl font-bold text-millionaire-gold mb-6 text-center">
              🎯 Join a Game
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Your Name
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter your name"
                  className="input-field w-full"
                  maxLength={20}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Game Code
                </label>
                <input
                  type="text"
                  value={gameCode}
                  onChange={(e) => setGameCode(e.target.value.toUpperCase())}
                  placeholder="Enter game code"
                  className="input-field w-full font-mono text-center text-lg"
                  maxLength={6}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Choose Avatar
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {['male-1', 'male-2', 'male-3', 'male-4', 'female-1', 'female-2', 'female-3', 'female-4'].map((avatarId) => {
                    const avatar = avatarId.startsWith('male') 
                      ? ['👨‍💼', '👨‍🔬', '👨‍🎨', '👨‍🚀'][parseInt(avatarId.split('-')[1]) - 1]
                      : ['👩‍💼', '👩‍🔬', '👩‍🎨', '👩‍🚀'][parseInt(avatarId.split('-')[1]) - 1];
                    
                    return (
                      <button
                        key={avatarId}
                        onClick={() => setSelectedAvatar(avatarId)}
                        className={`p-3 rounded-lg text-2xl transition-all ${
                          selectedAvatar === avatarId
                            ? 'bg-millionaire-blue border-2 border-millionaire-gold'
                            : 'bg-white/10 hover:bg-white/20'
                        }`}
                      >
                        {avatar}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={handleJoinGame}
                disabled={isJoining || connectionStatus === 'disconnected'}
                className={`w-full ${
                  connectionStatus === 'disconnected' 
                    ? 'btn-disabled' 
                    : isJoining 
                      ? 'btn-success opacity-75' 
                      : 'btn-success'
                }`}
              >
                {connectionStatus === 'disconnected' 
                  ? 'Not Connected' 
                  : isJoining 
                    ? 'Joining Game...' 
                    : 'Join Game'
                }
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-6 p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 text-center">
            {error}
          </div>
        )}

        {/* Game Rules */}
        <div className="mt-8 card">
          <h3 className="text-xl font-semibold text-millionaire-gold mb-4 text-center">
            🎯 How to Play
          </h3>
          <div className="grid md:grid-cols-3 gap-4 text-sm text-gray-300">
            <div className="text-center">
              <div className="text-2xl mb-2">🎮</div>
              <p>Host creates a game and shares the code with players</p>
            </div>
            <div className="text-center">
              <div className="text-2xl mb-2">📱</div>
              <p>Players join using their phones and answer questions</p>
            </div>
            <div className="text-center">
              <div className="text-2xl mb-2">💰</div>
              <p>Use lifelines and climb the money ladder to win!</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LobbyScreen; 