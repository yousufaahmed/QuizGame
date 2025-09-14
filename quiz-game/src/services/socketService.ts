import io from 'socket.io-client';
import { GameState, Player, Question, GameEvent } from '../types/game';
import { config } from '../config';

class SocketService {
  private socket: any = null;
  private gameId: string | null = null;
  private playerId: string | null = null;

  // Event callbacks
  private onGameStateUpdate: ((gameState: GameState) => void) | null = null;
  private onPlayerJoined: ((player: Player) => void) | null = null;
  private onPlayerLeft: ((playerId: string) => void) | null = null;
  private onQuestionReceived: ((question: Question) => void) | null = null;
  private onLifelineUsed: ((lifeline: string, data: any) => void) | null = null;
  private onGameEnded: ((results: any) => void) | null = null;
  private onError: ((error: string) => void) | null = null;

  connect(serverUrl: string = config.SERVER_URL): Promise<void> {
    return new Promise((resolve, reject) => {
      this.socket = io(serverUrl);

      this.socket.on('connect', () => {
        console.log('Connected to server');
        resolve();
      });

      this.socket.on('connect_error', (error: any) => {
        console.error('Connection error:', error);
        reject(error);
      });

      this.socket.on('disconnect', () => {
        console.log('Disconnected from server');
      });

      // Game events
      this.socket.on('gameStateUpdate', (gameState: GameState) => {
        if (this.onGameStateUpdate) {
          this.onGameStateUpdate(gameState);
        }
      });

      this.socket.on('playerJoined', (player: Player) => {
        if (this.onPlayerJoined) {
          this.onPlayerJoined(player);
        }
      });

      this.socket.on('playerLeft', (playerId: string) => {
        if (this.onPlayerLeft) {
          this.onPlayerLeft(playerId);
        }
      });

      this.socket.on('questionReceived', (question: Question) => {
        if (this.onQuestionReceived) {
          this.onQuestionReceived(question);
        }
      });

      this.socket.on('lifelineUsed', (lifeline: string, data: any) => {
        if (this.onLifelineUsed) {
          this.onLifelineUsed(lifeline, data);
        }
      });

      this.socket.on('gameEnded', (results: any) => {
        if (this.onGameEnded) {
          this.onGameEnded(results);
        }
      });

      this.socket.on('error', (error: string) => {
        if (this.onError) {
          this.onError(error);
        }
      });
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Host methods
  createGame(hostName: string, settings: any): Promise<{ gameId: string; hostId: string }> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Not connected'));
        return;
      }

      if (!this.socket.connected) {
        reject(new Error('Socket not connected'));
        return;
      }

      console.log('Creating game with:', { hostName, settings });
      
      // Add timeout to prevent hanging
      const timeout = setTimeout(() => {
        reject(new Error('Game creation timed out. Please try again.'));
      }, 10000); // 10 second timeout

      this.socket.emit('createGame', { hostName, settings }, (response: any) => {
        clearTimeout(timeout);
        console.log('Received createGame response:', response);
        
        if (response && response.success) {
          this.gameId = response.gameId;
          this.playerId = response.hostId;
          resolve(response);
        } else {
          reject(new Error(response?.error || 'Failed to create game'));
        }
      });
    });
  }

  startGame(): void {
    if (this.socket && this.gameId) {
      this.socket.emit('startGame', { gameId: this.gameId });
    }
  }

  nextQuestion(): void {
    if (this.socket && this.gameId) {
      this.socket.emit('nextQuestion', { gameId: this.gameId });
    }
  }

  useLifeline(lifelineType: string, data?: any): void {
    if (this.socket && this.gameId) {
      this.socket.emit('useLifeline', { gameId: this.gameId, type: lifelineType, data });
    }
  }

  uploadQuestions(questions: Question[]): void {
    if (this.socket && this.gameId) {
      this.socket.emit('uploadQuestions', { gameId: this.gameId, questions });
    }
  }

  // Player methods
  joinGame(gameId: string, playerName: string, avatar: string): Promise<{ playerId: string }> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Not connected'));
        return;
      }

      if (!this.socket.connected) {
        reject(new Error('Socket not connected'));
        return;
      }

      console.log('Joining game:', { gameId, playerName, avatar });
      
      // Add timeout to prevent hanging
      const timeout = setTimeout(() => {
        reject(new Error('Join game timed out. Please try again.'));
      }, 10000); // 10 second timeout

      this.socket.emit('joinGame', { gameId, playerName, avatar }, (response: any) => {
        clearTimeout(timeout);
        console.log('Received joinGame response:', response);
        
        if (response && response.success) {
          this.gameId = gameId;
          this.playerId = response.playerId;
          resolve(response);
        } else {
          reject(new Error(response?.error || 'Failed to join game'));
        }
      });
    });
  }

  submitAnswer(answer: number): void {
    if (this.socket && this.gameId && this.playerId) {
      this.socket.emit('submitAnswer', { 
        gameId: this.gameId, 
        playerId: this.playerId, 
        answer 
      });
    }
  }

  usePlayerLifeline(lifelineType: string): void {
    if (this.socket && this.gameId && this.playerId) {
      this.socket.emit('usePlayerLifeline', { 
        gameId: this.gameId, 
        playerId: this.playerId, 
        type: lifelineType 
      });
    }
  }

  quitGame(): void {
    if (this.socket && this.gameId && this.playerId) {
      this.socket.emit('quitGame', { 
        gameId: this.gameId, 
        playerId: this.playerId 
      });
    }
  }

  // Event listeners
  on(event: string, callback: Function): void {
    switch (event) {
      case 'gameStateUpdate':
        this.onGameStateUpdate = callback as (gameState: GameState) => void;
        break;
      case 'playerJoined':
        this.onPlayerJoined = callback as (player: Player) => void;
        break;
      case 'playerLeft':
        this.onPlayerLeft = callback as (playerId: string) => void;
        break;
      case 'questionReceived':
        this.onQuestionReceived = callback as (question: Question) => void;
        break;
      case 'lifelineUsed':
        this.onLifelineUsed = callback as (lifeline: string, data: any) => void;
        break;
      case 'gameEnded':
        this.onGameEnded = callback as (results: any) => void;
        break;
      case 'error':
        this.onError = callback as (error: string) => void;
        break;
    }
  }

  // Utility methods
  getGameId(): string | null {
    return this.gameId;
  }

  getPlayerId(): string | null {
    return this.playerId;
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();
export default socketService; 