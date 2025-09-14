# 🎯 Millionaire Game - Multiplayer Quiz

A real-time multiplayer version of "Who Wants to Be a Millionaire" built with React.js, TypeScript, and Socket.io.

## 🚀 Features

- **Multiplayer Support**: Up to 8 players can join a single game session
- **Real-time Communication**: Live updates using WebSocket connections
- **Host & Player Screens**: Separate interfaces for game host and players
- **Lifelines**: Classic 50:50, Ask the Audience, and Phone a Friend
- **Money Ladder**: Progressive difficulty with guaranteed amounts
- **Avatar System**: Choose from 16 pre-made cartoon avatars (8 male, 8 female)
- **Responsive Design**: Works on desktop and mobile devices
- **Game Code System**: Easy join system like Kahoot

## 🛠️ Tech Stack

### Frontend
- **React.js** with TypeScript
- **Tailwind CSS** for styling
- **Socket.io Client** for real-time communication
- **Responsive design** with mobile-first approach

### Backend
- **Node.js** with Express
- **Socket.io** for WebSocket connections
- **In-memory game state** management
- **CORS** enabled for cross-origin requests

## 📦 Installation

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Frontend Setup

1. Navigate to the project directory:
```bash
cd quiz-game
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

The frontend will be available at `http://localhost:3000`

### Backend Setup

1. Navigate to the server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

The backend will be available at `http://localhost:3001`

## 🎮 How to Play

### For Hosts

1. **Create a Game**:
   - Enter your name
   - Click "Create New Game"
   - Share the generated game code with players

2. **Manage the Game**:
   - Wait for players to join
   - Click "Start Game" when ready
   - Control question flow and lifelines
   - View real-time player answers

3. **Lifeline Controls**:
   - **50:50**: Remove two wrong answers
   - **Ask the Audience**: Show simulated audience poll
   - **Phone a Friend**: Get a friend's suggestion

### For Players

1. **Join a Game**:
   - Enter your name
   - Choose an avatar
   - Enter the game code from the host
   - Click "Join Game"

2. **Answer Questions**:
   - Read the question carefully
   - Select your answer (A, B, C, or D)
   - Use lifelines if needed
   - Wait for results

3. **Use Lifelines**:
   - **50:50**: Eliminates two wrong options
   - **Ask the Audience**: See audience poll results
   - **Phone a Friend**: Get a suggestion (70% accuracy)

4. **Quit Option**:
   - You can quit anytime to keep your current winnings
   - Guaranteed amounts: $1,000 and $32,000

## 🎯 Game Rules

### Money Ladder
- 15 questions total
- Progressive difficulty
- Guaranteed amounts at $1,000 and $32,000
- Final prize: $1,000,000

### Lifelines
- Each player gets 3 lifelines per game
- Can only use each lifeline once
- Host can trigger lifelines for all players

### Winning
- Answer all 15 questions correctly to win $1,000,000
- Quit anytime to keep current winnings
- Wrong answer = game over (unless at guaranteed amount)

## 🎨 Customization

### Adding Questions
Edit the `sampleQuestions` array in `server/server.js`:

```javascript
const sampleQuestions = [
  {
    id: 'unique-id',
    text: 'Your question here?',
    options: ['Option A', 'Option B', 'Option C', 'Option D'],
    correctAnswer: 0, // 0-3 (A=0, B=1, C=2, D=3)
    difficulty: 'easy', // 'easy', 'medium', 'hard'
    category: 'Category Name'
  }
];
```

### Styling
- Modify `src/index.css` for custom styles
- Update `tailwind.config.js` for theme customization
- Avatar images can be replaced in `src/data/avatars.ts`

## 🔧 Development

### Project Structure
```
quiz-game/
├── src/
│   ├── components/          # React components
│   ├── services/           # Socket.io service
│   ├── types/              # TypeScript interfaces
│   ├── data/               # Static data (avatars)
│   └── App.tsx             # Main app component
├── server/
│   ├── server.js           # Backend server
│   └── package.json        # Backend dependencies
└── package.json            # Frontend dependencies
```

### Available Scripts

**Frontend:**
- `npm start` - Start development server
- `npm build` - Build for production
- `npm test` - Run tests

**Backend:**
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon

## 🌐 Deployment

### Frontend Deployment
1. Build the project: `npm run build`
2. Deploy the `build` folder to your hosting service
3. Update the server URL in `src/services/socketService.ts`

### Backend Deployment
1. Deploy the `server` folder to your hosting service
2. Set environment variables if needed
3. Ensure the port is accessible

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🐛 Known Issues

- Game state is lost on server restart (in-memory storage)
- No persistent user accounts
- Limited question database

## 🔮 Future Enhancements

- [ ] Database integration for persistent storage
- [ ] User authentication system
- [ ] Custom question upload interface
- [ ] Tournament mode
- [ ] Sound effects and animations
- [ ] Mobile app version
- [ ] Analytics and leaderboards

## 📞 Support

For issues and questions, please create an issue in the repository.

---

**Enjoy playing Millionaire Game! 🎯💰**
