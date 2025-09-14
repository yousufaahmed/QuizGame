import React, { useState, useEffect } from 'react';
import socketService from '../services/socketService';
import { GameState, Player, Question, MONEY_LADDER } from '../types/game';
import MoneyLadder from './MoneyLadder';
import PlayerList from './PlayerList';
import QuestionDisplay from './QuestionDisplay';
import LifelineControls from './LifelineControls';

interface HostScreenProps {
  gameId: string;
  hostId: string;
  onBackToLobby: () => void;
}

const HostScreen: React.FC<HostScreenProps> = ({ gameId, hostId, onBackToLobby }) => {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [gameStatus, setGameStatus] = useState<'waiting' | 'playing' | 'finished'>('waiting');
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    // Set up socket event listeners
    socketService.on('gameStateUpdate', handleGameStateUpdate);
    socketService.on('questionReceived', handleQuestionReceived);
    socketService.on('error', handleError);

    return () => {
      // Cleanup listeners
    };
  }, []);

  const handleGameStateUpdate = (newGameState: GameState) => {
    setGameState(newGameState);
    setGameStatus(newGameState.gameStatus);
    setTimeRemaining(newGameState.timeRemaining);
  };

  const handleQuestionReceived = (question: Question) => {
    setCurrentQuestion(question);
    setShowResults(false);
  };

  const handleError = (error: string) => {
    console.error('Game error:', error);
    alert(`Error: ${error}`);
  };

  const handleStartGame = () => {
    socketService.startGame();
  };

  const handleNextQuestion = () => {
    socketService.nextQuestion();
  };

  const handleShowResults = () => {
    setShowResults(true);
  };

  const handleUseLifeline = (lifelineType: string) => {
    socketService.useLifeline(lifelineType);
  };

  const formatGameCode = (code: string) => {
    return code.toUpperCase().padEnd(6, '•');
  };

  if (!gameState) {
    return (
      <div className="min-h-screen bg-game-dark flex items-center justify-center">
        <div className="card text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-millionaire-gold mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold mb-2">Loading Game...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-game-dark p-4">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-millionaire-gold">🎮 Host Dashboard</h1>
          <p className="text-gray-400">Game Code: <span className="font-mono text-lg text-white">{formatGameCode(gameId)}</span></p>
        </div>
        <button onClick={onBackToLobby} className="btn-secondary">
          ← Back to Lobby
        </button>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Left Sidebar - Money Ladder */}
        <div className="lg:col-span-1">
          <MoneyLadder 
            currentQuestion={gameState.currentQuestion}
            moneyLadder={MONEY_LADDER}
          />
        </div>

        {/* Main Content */}
        <div className="lg:col-span-2">
          {gameStatus === 'waiting' && (
            <div className="card text-center">
              <h2 className="text-2xl font-bold text-millionaire-gold mb-4">Waiting for Players</h2>
              <p className="text-gray-300 mb-6">Share the game code with players to start</p>
              
              <div className="bg-white/5 p-4 rounded-lg mb-6">
                <p className="text-sm text-gray-400 mb-2">Game Code</p>
                <p className="text-4xl font-mono font-bold text-millionaire-gold">{gameId.toUpperCase()}</p>
              </div>

              <div className="mb-6">
                <p className="text-gray-300 mb-2">Players ({gameState.players.length}/8)</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {gameState.players.map((player) => (
                    <div key={player.id} className="bg-white/10 p-2 rounded text-center">
                      <div className="text-2xl mb-1">{player.avatar}</div>
                      <p className="text-sm text-white">{player.name}</p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={handleStartGame}
                disabled={gameState.players.length < 1}
                className="btn-primary"
              >
                Start Game ({gameState.players.length} players)
              </button>
            </div>
          )}

          {gameStatus === 'playing' && currentQuestion && (
            <div className="space-y-6">
              <QuestionDisplay 
                question={currentQuestion}
                showResults={showResults}
                timeRemaining={timeRemaining}
                answers={gameState.answers}
                players={gameState.players}
              />

              <div className="flex gap-4">
                {!showResults ? (
                  <button onClick={handleShowResults} className="btn-success">
                    Show Results
                  </button>
                ) : (
                  <button onClick={handleNextQuestion} className="btn-primary">
                    Next Question
                  </button>
                )}
              </div>
            </div>
          )}

          {gameStatus === 'finished' && (
            <div className="card text-center">
              <h2 className="text-2xl font-bold text-millionaire-gold mb-4">Game Finished!</h2>
              <div className="space-y-4">
                {gameState.players
                  .sort((a, b) => b.money - a.money)
                  .map((player, index) => (
                    <div key={player.id} className="flex items-center justify-between bg-white/5 p-4 rounded">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{player.avatar}</span>
                        <span className="text-white font-semibold">{player.name}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-millionaire-gold font-bold">${player.money.toLocaleString()}</p>
                        <p className="text-sm text-gray-400">#{index + 1}</p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar - Players & Controls */}
        <div className="lg:col-span-1 space-y-6">
          <PlayerList players={gameState.players} />
          
          {gameStatus === 'playing' && (
            <LifelineControls 
              onUseLifeline={handleUseLifeline}
              lifelineResults={gameState.lifelineResults}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default HostScreen; 