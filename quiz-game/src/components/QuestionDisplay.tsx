import React from 'react';
import { Question, Player } from '../types/game';

interface QuestionDisplayProps {
  question: Question;
  showResults: boolean;
  timeRemaining: number;
  answers: { [playerId: string]: number };
  players: Player[];
}

const QuestionDisplay: React.FC<QuestionDisplayProps> = ({
  question,
  showResults,
  timeRemaining,
  answers,
  players
}) => {
  const getAnswerCount = (optionIndex: number) => {
    return Object.values(answers).filter(answer => answer === optionIndex).length;
  };

  const getAnswerPercentage = (optionIndex: number) => {
    const totalAnswers = Object.keys(answers).length;
    if (totalAnswers === 0) return 0;
    return Math.round((getAnswerCount(optionIndex) / totalAnswers) * 100);
  };

  const isCorrectAnswer = (optionIndex: number) => {
    return optionIndex === question.correctAnswer;
  };

  return (
    <div className="card">
      {/* Question Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-millionaire-gold">
            Question #{question.correctAnswer + 1}
          </h2>
          <div className="text-right">
            <div className="text-sm text-gray-400">Time Remaining</div>
            <div className={`text-2xl font-mono font-bold ${
              timeRemaining <= 10 ? 'text-red-400 animate-pulse' : 'text-white'
            }`}>
              {timeRemaining}s
            </div>
          </div>
        </div>
        
        <div className="bg-white/5 p-4 rounded-lg">
          <p className="text-lg text-white leading-relaxed">{question.text}</p>
        </div>
      </div>

      {/* Answer Options */}
      <div className="space-y-3 mb-6">
        {question.options.map((option, index) => {
          const answerCount = getAnswerCount(index);
          const answerPercentage = getAnswerPercentage(index);
          const isCorrect = isCorrectAnswer(index);
          
          let optionClassName = 'question-option p-4';
          if (showResults) {
            if (isCorrect) {
              optionClassName += ' correct';
            } else if (answerCount > 0) {
              optionClassName += ' incorrect';
            }
          }

          return (
            <div key={index} className={optionClassName}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white font-bold">
                    {String.fromCharCode(65 + index)}
                  </div>
                  <span className="text-white font-medium">{option}</span>
                </div>
                
                {showResults && (
                  <div className="text-right">
                    <div className="text-sm text-gray-400">
                      {answerCount} player{answerCount !== 1 ? 's' : ''}
                    </div>
                    <div className="text-lg font-bold text-white">
                      {answerPercentage}%
                    </div>
                  </div>
                )}
              </div>
              
              {/* Progress bar for answer distribution */}
              {showResults && (
                <div className="mt-2 bg-white/10 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all duration-500 ${
                      isCorrect ? 'bg-millionaire-green' : 'bg-gray-500'
                    }`}
                    style={{ width: `${answerPercentage}%` }}
                  ></div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Player Answers Summary */}
      {showResults && (
        <div className="bg-white/5 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-millionaire-gold mb-3">Player Answers</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {players.map((player) => {
              const playerAnswer = answers[player.id];
              const hasAnswered = playerAnswer !== undefined;
              const isCorrect = hasAnswered && playerAnswer === question.correctAnswer;
              
              return (
                <div key={player.id} className="text-center p-2 rounded bg-white/5">
                  <div className="text-2xl mb-1">{player.avatar}</div>
                  <div className="text-sm text-white font-medium truncate">{player.name}</div>
                  <div className="text-xs text-gray-400">
                    {hasAnswered ? (
                      <span className={isCorrect ? 'text-millionaire-green' : 'text-millionaire-red'}>
                        {String.fromCharCode(65 + playerAnswer)}
                        {isCorrect ? ' ✓' : ' ✗'}
                      </span>
                    ) : (
                      <span className="text-gray-500">No answer</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Question Info */}
      <div className="mt-4 flex justify-between text-sm text-gray-400">
        <span>Category: {question.category}</span>
        <span>Difficulty: {question.difficulty}</span>
      </div>
    </div>
  );
};

export default QuestionDisplay; 