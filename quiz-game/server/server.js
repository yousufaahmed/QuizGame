const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:3000", "http://10.144.1.111:3000"],
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// Game state storage
const games = new Map();
const players = new Map();

// Sample questions for testing
const sampleQuestions = [
  {
    id: '1',
    text: 'What is the capital of France?',
    options: ['London', 'Berlin', 'Paris', 'Madrid'],
    correctAnswer: 2,
    difficulty: 'easy',
    category: 'Geography'
  },
  {
    id: '2',
    text: 'Which planet is known as the Red Planet?',
    options: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
    correctAnswer: 1,
    difficulty: 'easy',
    category: 'Science'
  },
  {
    id: '3',
    text: 'What is 2 + 2?',
    options: ['3', '4', '5', '6'],
    correctAnswer: 1,
    difficulty: 'easy',
    category: 'Math'
  }
];

// Socket connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Create a new game
  socket.on('createGame', (data, callback) => {
    console.log('Received createGame request:', data);
    try {
      const { hostName, settings } = data;
      const gameId = uuidv4().substring(0, 6).toUpperCase();
      const hostId = uuidv4();
      
      const game = {
        gameId,
        hostId,
        players: [],
        currentQuestion: 0,
        questions: sampleQuestions,
        gameStatus: 'waiting',
        currentRound: 0,
        timeRemaining: 30,
        answers: {},
        lifelineResults: {},
        moneyLadder: [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000]
      };

      const host = {
        id: hostId,
        name: hostName,
        avatar: '🎮',
        currentQuestion: 0,
        money: 0,
        lifelines: {
          fiftyFifty: true,
          askAudience: true,
          phoneFriend: true
        },
        hasQuit: false,
        isEliminated: false,
        score: 0,
        streak: 0
      };

      game.players.push(host);
      games.set(gameId, game);
      players.set(socket.id, { gameId, playerId: hostId, isHost: true });

      socket.join(gameId);
      
      console.log('Sending callback response:', { success: true, gameId, hostId });
      callback({ success: true, gameId, hostId });
      io.to(gameId).emit('gameStateUpdate', game);
      
      console.log(`Game created: ${gameId} by ${hostName}`);
    } catch (error) {
      console.error('Error creating game:', error);
      callback({ success: false, error: 'Failed to create game' });
    }
  });

  // Join an existing game
  socket.on('joinGame', (data, callback) => {
    try {
      const { gameId, playerName, avatar } = data;
      const game = games.get(gameId);

      if (!game) {
        callback({ success: false, error: 'Game not found' });
        return;
      }

      if (game.gameStatus !== 'waiting') {
        callback({ success: false, error: 'Game already started' });
        return;
      }

      if (game.players.length >= 8) {
        callback({ success: false, error: 'Game is full' });
        return;
      }

      const playerId = uuidv4();
      const player = {
        id: playerId,
        name: playerName,
        avatar: avatar || '👤',
        currentQuestion: 0,
        money: 0,
        lifelines: {
          fiftyFifty: true,
          askAudience: true,
          phoneFriend: true
        },
        hasQuit: false,
        isEliminated: false,
        score: 0,
        streak: 0
      };

      game.players.push(player);
      players.set(socket.id, { gameId, playerId, isHost: false });

      socket.join(gameId);
      
      callback({ success: true, playerId });
      io.to(gameId).emit('gameStateUpdate', game);
      io.to(gameId).emit('playerJoined', player);
      
      console.log(`Player ${playerName} joined game ${gameId}`);
    } catch (error) {
      console.error('Error joining game:', error);
      callback({ success: false, error: 'Failed to join game' });
    }
  });

  // Start the game
  socket.on('startGame', (data) => {
    const { gameId } = data;
    const game = games.get(gameId);
    const playerInfo = players.get(socket.id);

    if (!game || !playerInfo || !playerInfo.isHost) {
      return;
    }

    game.gameStatus = 'playing';
    game.currentQuestion = 0;
    game.timeRemaining = 30;
    game.answers = {};

    // Send first question
    const question = game.questions[0];
    io.to(gameId).emit('gameStateUpdate', game);
    io.to(gameId).emit('questionReceived', question);
    
    console.log(`Game ${gameId} started`);
  });

  // Submit answer
  socket.on('submitAnswer', (data) => {
    const { gameId, playerId, answer } = data;
    const game = games.get(gameId);
    const playerInfo = players.get(socket.id);

    if (!game || !playerInfo || playerInfo.playerId !== playerId) {
      return;
    }

    game.answers[playerId] = answer;
    
    // Update player money based on correct answer
    const currentQuestion = game.questions[game.currentQuestion];
    if (answer === currentQuestion.correctAnswer) {
      const player = game.players.find(p => p.id === playerId);
      if (player) {
        player.money = game.moneyLadder[game.currentQuestion];
        player.currentQuestion = game.currentQuestion;
        player.score += 1;
        player.streak += 1;
      }
    } else {
      const player = game.players.find(p => p.id === playerId);
      if (player) {
        player.streak = 0;
      }
    }

    io.to(gameId).emit('gameStateUpdate', game);
    
    console.log(`Player ${playerId} answered: ${answer}`);
  });

  // Use lifeline (host)
  socket.on('useLifeline', (data) => {
    const { gameId, type } = data;
    const game = games.get(gameId);
    const playerInfo = players.get(socket.id);

    if (!game || !playerInfo || !playerInfo.isHost) {
      return;
    }

    // Simulate lifeline results
    switch (type) {
      case 'fiftyFifty':
        const currentQuestion = game.questions[game.currentQuestion];
        const wrongOptions = [0, 1, 2, 3].filter(i => i !== currentQuestion.correctAnswer);
        const remainingOptions = [currentQuestion.correctAnswer, ...wrongOptions.slice(0, 1)];
        game.lifelineResults.fiftyFifty = remainingOptions;
        break;
      
      case 'askAudience':
        const audienceVotes = {};
        [0, 1, 2, 3].forEach(option => {
          audienceVotes[option] = Math.floor(Math.random() * 100) + 10;
        });
        game.lifelineResults.askAudience = audienceVotes;
        break;
      
      case 'phoneFriend':
        const suggestion = Math.floor(Math.random() * 4);
        game.lifelineResults.phoneFriend = { playerId: 'friend', suggestion };
        break;
    }

    io.to(gameId).emit('gameStateUpdate', game);
    console.log(`Lifeline ${type} used in game ${gameId}`);
  });

  // Use player lifeline
  socket.on('usePlayerLifeline', (data) => {
    const { gameId, playerId, type } = data;
    const game = games.get(gameId);
    const playerInfo = players.get(socket.id);

    if (!game || !playerInfo || playerInfo.playerId !== playerId) {
      return;
    }

    const player = game.players.find(p => p.id === playerId);
    if (player && player.lifelines[type]) {
      player.lifelines[type] = false;
      io.to(gameId).emit('gameStateUpdate', game);
      console.log(`Player ${playerId} used ${type} lifeline`);
    }
  });

  // Next question
  socket.on('nextQuestion', (data) => {
    const { gameId } = data;
    const game = games.get(gameId);
    const playerInfo = players.get(socket.id);

    if (!game || !playerInfo || !playerInfo.isHost) {
      return;
    }

    game.currentQuestion++;
    game.timeRemaining = 30;
    game.answers = {};
    game.lifelineResults = {};

    if (game.currentQuestion >= game.questions.length) {
      game.gameStatus = 'finished';
      io.to(gameId).emit('gameStateUpdate', game);
      console.log(`Game ${gameId} finished`);
    } else {
      const question = game.questions[game.currentQuestion];
      io.to(gameId).emit('gameStateUpdate', game);
      io.to(gameId).emit('questionReceived', question);
      console.log(`Next question in game ${gameId}`);
    }
  });

  // Quit game
  socket.on('quitGame', (data) => {
    const { gameId, playerId } = data;
    const game = games.get(gameId);
    const playerInfo = players.get(socket.id);

    if (!game || !playerInfo || playerInfo.playerId !== playerId) {
      return;
    }

    const player = game.players.find(p => p.id === playerId);
    if (player) {
      player.hasQuit = true;
      io.to(gameId).emit('gameStateUpdate', game);
      console.log(`Player ${playerId} quit game ${gameId}`);
    }
  });

  // Disconnect handling
  socket.on('disconnect', () => {
    const playerInfo = players.get(socket.id);
    if (playerInfo) {
      const game = games.get(playerInfo.gameId);
      if (game) {
        const player = game.players.find(p => p.id === playerInfo.playerId);
        if (player) {
          player.isEliminated = true;
          io.to(playerInfo.gameId).emit('gameStateUpdate', game);
          console.log(`Player ${player.name} disconnected from game ${playerInfo.gameId}`);
        }
      }
      players.delete(socket.id);
    }
    console.log('User disconnected:', socket.id);
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', games: games.size, players: players.size });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Quiz game server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
}); 