import React from 'react';
import { Question } from '../types/game';

interface QuestionAnswerProps {
  question: Question;
  selectedAnswer: number | null;
  onAnswerSelect: (answerIndex: number) => void;
  timeRemaining: number;
  hasAnswered: boolean;
  showResults: boolean;
  correctAnswer: number;
  lifelineResults: any;
}

const QuestionAnswer: React.FC<QuestionAnswerProps> = ({
  question,
  selectedAnswer,
  onAnswerSelect,
  timeRemaining,
  hasAnswered,
  showResults,
  correctAnswer,
  lifelineResults
}) => {
  const isCorrectAnswer = (optionIndex: number) => {
    return optionIndex === correctAnswer;
  };

  const isFiftyFiftyActive = lifelineResults?.fiftyFifty;
  const isAskAudienceActive = lifelineResults?.askAudience;
  const isPhoneFriendActive = lifelineResults?.phoneFriend;

  const shouldShowOption = (optionIndex: number) => {
    if (isFiftyFiftyActive) {
      return isFiftyFiftyActive.includes(optionIndex);
    }
    return true;
  };

  const getAudiencePercentage = (optionIndex: number) => {
    if (!isAskAudienceActive) return null;
    return isAskAudienceActive[optionIndex] || 0;
  };

  const getPhoneFriendSuggestion = () => {
    if (!isPhoneFriendActive) return null;
    return isPhoneFriendActive.suggestion;
  };

  return (
    <div className="card">
      {/* Question Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-millionaire-gold">
            Question #{question.id}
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
          if (!shouldShowOption(index)) return null;

          const isSelected = selectedAnswer === index;
          const isCorrect = isCorrectAnswer(index);
          const audiencePercentage = getAudiencePercentage(index);
          const phoneSuggestion = getPhoneFriendSuggestion();
          
          let optionClassName = 'question-option p-4';
          
          if (isSelected) {
            optionClassName += ' selected';
          }
          
          if (showResults) {
            if (isCorrect) {
              optionClassName += ' correct';
            } else if (isSelected) {
              optionClassName += ' incorrect';
            }
          }

          return (
            <div 
              key={index} 
              className={`${optionClassName} cursor-pointer hover:bg-white/10 transition-colors`}
              onClick={() => {
                console.log('Option clicked:', index, 'hasAnswered:', hasAnswered, 'showResults:', showResults);
                if (!hasAnswered && !showResults) {
                  onAnswerSelect(index);
                }
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white font-bold">
                    {String.fromCharCode(65 + index)}
                  </div>
                  <span className="text-white font-medium">{option}</span>
                </div>
                
                <div className="text-right">
                  {/* Audience Results */}
                  {isAskAudienceActive && (
                    <div className="text-sm text-yellow-400">
                      {audiencePercentage}%
                    </div>
                  )}
                  
                  {/* Phone Friend Suggestion */}
                  {isPhoneFriendActive && phoneSuggestion === index && (
                    <div className="text-sm text-blue-400">
                      📞 Friend's Pick
                    </div>
                  )}
                  
                  {/* Selection Status */}
                  {isSelected && (
                    <div className="text-sm text-white font-bold">
                      Your Answer
                    </div>
                  )}
                </div>
              </div>
              
              {/* Audience Progress Bar */}
              {isAskAudienceActive && (
                <div className="mt-2 bg-white/10 rounded-full h-2">
                  <div 
                    className="h-2 rounded-full bg-yellow-400 transition-all duration-500"
                    style={{ width: `${audiencePercentage}%` }}
                  ></div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Lifeline Results */}
      {(isAskAudienceActive || isPhoneFriendActive) && (
        <div className="bg-white/5 p-4 rounded-lg mb-4">
          <h3 className="text-lg font-semibold text-millionaire-gold mb-3">Lifeline Results</h3>
          
          {isAskAudienceActive && (
            <div className="mb-3">
              <p className="text-sm text-gray-300 mb-2">📊 Ask the Audience Results:</p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {question.options.map((option, index) => {
                  if (!shouldShowOption(index)) return null;
                  const percentage = getAudiencePercentage(index);
                  return (
                    <div key={index} className="flex justify-between">
                      <span className="text-gray-300">{String.fromCharCode(65 + index)}: {option}</span>
                      <span className="text-yellow-400 font-bold">{percentage}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          
          {isPhoneFriendActive && (
            <div>
              <p className="text-sm text-gray-300 mb-2">📞 Phone a Friend:</p>
                             <p className="text-blue-400 font-medium">
                 "I think the answer is {String.fromCharCode(65 + (lifelineResults.phoneFriend?.suggestion || 0))}: {question.options[lifelineResults.phoneFriend?.suggestion || 0]}"
               </p>
            </div>
          )}
        </div>
      )}

      {/* Answer Status */}
      {hasAnswered && !showResults && (
        <div className="bg-millionaire-blue/20 border border-millionaire-blue p-4 rounded-lg text-center">
          <p className="text-millionaire-blue font-semibold">✓ Answer Submitted!</p>
          <p className="text-gray-300 text-sm">Waiting for other players...</p>
        </div>
      )}

      {/* Results */}
      {showResults && (
        <div className="bg-white/5 p-4 rounded-lg text-center">
          {selectedAnswer === correctAnswer ? (
            <div className="text-millionaire-green">
              <p className="text-xl font-bold">🎉 Correct!</p>
              <p className="text-sm">Great job!</p>
            </div>
          ) : (
            <div className="text-millionaire-red">
              <p className="text-xl font-bold">❌ Incorrect</p>
              <p className="text-sm">The correct answer was {String.fromCharCode(65 + correctAnswer)}</p>
            </div>
          )}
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

export default QuestionAnswer; 