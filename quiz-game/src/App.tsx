import React, { useState, useEffect } from 'react';

import HostScreen from './components/HostScreen';
import PlayerScreen from './components/PlayerScreen';
import LobbyScreen from './components/LobbyScreen';
import socketService from './services/socketService';

function App() {
  const [currentScreen, setCurrentScreen] = useState<'lobby' | 'host' | 'player'>('lobby');
  const [gameId, setGameId] = useState<string>('');
  const [playerId, setPlayerId] = useState<string>('');
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Connect to socket server
    socketService.connect()
      .then(() => {
        setIsConnected(true);
        console.log('Connected to game server');
      })
      .catch((error) => {
        console.error('Failed to connect:', error);
      });

    return () => {
      socketService.disconnect();
    };
  }, []);

  const handleCreateGame = (gameData: { gameId: string; hostId: string }) => {
    setGameId(gameData.gameId);
    setPlayerId(gameData.hostId);
    setCurrentScreen('host');
  };

  const handleJoinGame = (gameData: { gameId: string; playerId: string }) => {
    setGameId(gameData.gameId);
    setPlayerId(gameData.playerId);
    setCurrentScreen('player');
  };

  const handleBackToLobby = () => {
    setCurrentScreen('lobby');
    setGameId('');
    setPlayerId('');
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-game-dark flex items-center justify-center">
        <div className="card text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-millionaire-gold mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold mb-2">Connecting to Game Server...</h2>
          <p className="text-gray-400">Please wait while we establish a connection.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App min-h-screen bg-game-dark">
      {currentScreen === 'lobby' && (
        <LobbyScreen 
          onCreateGame={handleCreateGame}
          onJoinGame={handleJoinGame}
        />
      )}
      
      {currentScreen === 'host' && (
        <HostScreen 
          gameId={gameId}
          hostId={playerId}
          onBackToLobby={handleBackToLobby}
        />
      )}
      
      {currentScreen === 'player' && (
        <PlayerScreen 
          gameId={gameId}
          playerId={playerId}
          onBackToLobby={handleBackToLobby}
        />
      )}
    </div>
  );
}

export default App;
