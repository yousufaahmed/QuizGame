import React, { useState, useEffect } from 'react';
import socketService from '../services/socketService';
import { GameState, Player, Question, MONEY_LADDER } from '../types/game';
import MoneyLadder from './MoneyLadder';
import QuestionAnswer from './QuestionAnswer';
import LifelineButtons from './LifelineButtons';

interface PlayerScreenProps {
  gameId: string;
  playerId: string;
  onBackToLobby: () => void;
}

const PlayerScreen: React.FC<PlayerScreenProps> = ({ gameId, playerId, onBackToLobby }) => {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [gameStatus, setGameStatus] = useState<'waiting' | 'playing' | 'finished'>('waiting');
  const [showResults, setShowResults] = useState(false);
  const [hasAnswered, setHasAnswered] = useState(false);

  const currentPlayer = gameState?.players.find(p => p.id === playerId);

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
    
    // Check if we've answered this question
    if (newGameState.answers[playerId] !== undefined) {
      setHasAnswered(true);
      setSelectedAnswer(newGameState.answers[playerId]);
    }
  };

  const handleQuestionReceived = (question: Question) => {
    setCurrentQuestion(question);
    setSelectedAnswer(null);
    setHasAnswered(false);
    setShowResults(false);
  };

  const handleError = (error: string) => {
    console.error('Game error:', error);
    alert(`Error: ${error}`);
  };

  const handleAnswerSelect = (answerIndex: number) => {
    if (hasAnswered || gameStatus !== 'playing') return;
    
    setSelectedAnswer(answerIndex);
    socketService.submitAnswer(answerIndex);
    setHasAnswered(true);
  };

  const handleUseLifeline = (lifelineType: string) => {
    if (!currentPlayer || !currentPlayer.lifelines[lifelineType as keyof typeof currentPlayer.lifelines]) {
      return;
    }
    
    socketService.usePlayerLifeline(lifelineType);
  };

  const handleQuitGame = () => {
    if (window.confirm('Are you sure you want to quit? You will keep your current winnings.')) {
      socketService.quitGame();
    }
  };

  if (!gameState || !currentPlayer) {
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
          <h1 className="text-3xl font-bold text-millionaire-gold">🎯 Player Dashboard</h1>
          <p className="text-gray-400">Welcome, <span className="text-white font-semibold">{currentPlayer.name}</span></p>
        </div>
        <button onClick={onBackToLobby} className="btn-secondary">
          ← Leave Game
        </button>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Left Sidebar - Money Ladder */}
        <div className="lg:col-span-1">
          <MoneyLadder 
            currentQuestion={gameState.currentQuestion}
            moneyLadder={MONEY_LADDER}
            playerMoney={currentPlayer.money}
          />
        </div>

        {/* Main Content */}
        <div className="lg:col-span-2">
          {gameStatus === 'waiting' && (
            <div className="card text-center">
              <h2 className="text-2xl font-bold text-millionaire-gold mb-4">Waiting for Host</h2>
              <p className="text-gray-300 mb-6">The host will start the game soon...</p>
              
              <div className="bg-white/5 p-4 rounded-lg mb-6">
                <div className="text-4xl mb-2">{currentPlayer.avatar}</div>
                <p className="text-white font-semibold">{currentPlayer.name}</p>
                <p className="text-gray-400">Ready to play!</p>
              </div>

              <div className="text-sm text-gray-400">
                <p>Players in game: {gameState.players.length}</p>
                <p>Your current money: ${currentPlayer.money.toLocaleString()}</p>
              </div>
            </div>
          )}

          {gameStatus === 'playing' && currentQuestion && (
            <div className="space-y-6">
              <QuestionAnswer 
                question={currentQuestion}
                selectedAnswer={selectedAnswer}
                onAnswerSelect={handleAnswerSelect}
                timeRemaining={timeRemaining}
                hasAnswered={hasAnswered}
                showResults={showResults}
                correctAnswer={currentQuestion.correctAnswer}
                lifelineResults={gameState.lifelineResults}
              />

              {hasAnswered && !showResults && (
                <div className="text-center">
                  <p className="text-gray-300">Answer submitted! Waiting for other players...</p>
                </div>
              )}
            </div>
          )}

          {gameStatus === 'finished' && (
            <div className="card text-center">
              <h2 className="text-2xl font-bold text-millionaire-gold mb-4">Game Finished!</h2>
              <div className="bg-white/5 p-6 rounded-lg mb-6">
                <div className="text-4xl mb-2">{currentPlayer.avatar}</div>
                <p className="text-white font-semibold text-xl mb-2">{currentPlayer.name}</p>
                <p className="text-millionaire-gold font-bold text-2xl">
                  ${currentPlayer.money.toLocaleString()}
                </p>
                <p className="text-gray-400 mt-2">Final Winnings</p>
              </div>

              <div className="space-y-2">
                {gameState.players
                  .sort((a, b) => b.money - a.money)
                  .map((player, index) => (
                    <div key={player.id} className={`flex items-center justify-between p-3 rounded ${
                      player.id === playerId ? 'bg-millionaire-blue/20 border border-millionaire-blue' : 'bg-white/5'
                    }`}>
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{player.avatar}</span>
                        <span className="text-white">{player.name}</span>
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

        {/* Right Sidebar - Player Info & Lifelines */}
        <div className="lg:col-span-1 space-y-6">
          {/* Player Info */}
          <div className="card">
            <h3 className="text-lg font-semibold text-millionaire-gold mb-4">Your Info</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{currentPlayer.avatar}</span>
                <div>
                  <p className="text-white font-semibold">{currentPlayer.name}</p>
                  <p className="text-gray-400 text-sm">Question {currentPlayer.currentQuestion + 1}</p>
                </div>
              </div>
              
              <div className="bg-white/5 p-3 rounded">
                <p className="text-sm text-gray-400">Current Money</p>
                <p className="text-millionaire-gold font-bold text-xl">${currentPlayer.money.toLocaleString()}</p>
              </div>

              {currentPlayer.hasQuit && (
                <div className="bg-yellow-500/20 border border-yellow-500/50 p-3 rounded">
                  <p className="text-yellow-300 text-sm">You quit and kept your winnings!</p>
                </div>
              )}
            </div>
          </div>

          {/* Lifelines */}
          {gameStatus === 'playing' && !currentPlayer.hasQuit && (
            <LifelineButtons 
              lifelines={currentPlayer.lifelines}
              onUseLifeline={handleUseLifeline}
              lifelineResults={gameState.lifelineResults}
            />
          )}

          {/* Quit Button */}
          {gameStatus === 'playing' && !currentPlayer.hasQuit && (
            <button onClick={handleQuitGame} className="btn-danger w-full">
              Quit & Keep Winnings
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlayerScreen; 