import React from 'react';

interface LifelineButtonsProps {
  lifelines: {
    fiftyFifty: boolean;
    askAudience: boolean;
    phoneFriend: boolean;
  };
  onUseLifeline: (lifelineType: string) => void;
  lifelineResults: {
    fiftyFifty?: number[];
    askAudience?: { [option: number]: number };
    phoneFriend?: { playerId: string; suggestion: number };
  };
}

const LifelineButtons: React.FC<LifelineButtonsProps> = ({ 
  lifelines, 
  onUseLifeline, 
  lifelineResults 
}) => {
  const getLifelineIcon = (type: string) => {
    switch (type) {
      case 'fiftyFifty':
        return '🎯';
      case 'askAudience':
        return '👥';
      case 'phoneFriend':
        return '📞';
      default:
        return '❓';
    }
  };

  const getLifelineName = (type: string) => {
    switch (type) {
      case 'fiftyFifty':
        return '50:50';
      case 'askAudience':
        return 'Ask Audience';
      case 'phoneFriend':
        return 'Phone Friend';
      default:
        return 'Unknown';
    }
  };

  const isLifelineUsed = (type: string) => {
    return lifelineResults[type as keyof typeof lifelineResults] !== undefined;
  };

  const renderLifelineResult = (type: string) => {
    const result = lifelineResults[type as keyof typeof lifelineResults];
    
    if (!result) return null;

    switch (type) {
      case 'fiftyFifty':
        const fiftyFiftyResult = result as number[];
        return (
          <div className="mt-2 p-2 bg-blue-500/20 border border-blue-500/50 rounded text-sm">
            <p className="text-blue-300 mb-1">50:50 Result:</p>
            <p className="text-white">Options {fiftyFiftyResult.map(i => i + 1).join(' & ')} remain</p>
          </div>
        );
      
      case 'askAudience':
        const audienceResult = result as { [option: number]: number };
        const totalVotes = Object.values(audienceResult).reduce((sum, votes) => sum + votes, 0);
        return (
          <div className="mt-2 p-2 bg-green-500/20 border border-green-500/50 rounded text-sm">
            <p className="text-green-300 mb-1">Audience Vote:</p>
            {Object.entries(audienceResult).map(([option, votes]) => (
              <div key={option} className="flex justify-between text-white">
                <span>Option {parseInt(option) + 1}:</span>
                <span>{Math.round((votes / totalVotes) * 100)}%</span>
              </div>
            ))}
          </div>
        );
      
      case 'phoneFriend':
        const phoneResult = result as { playerId: string; suggestion: number };
        return (
          <div className="mt-2 p-2 bg-purple-500/20 border border-purple-500/50 rounded text-sm">
            <p className="text-purple-300 mb-1">Friend's Suggestion:</p>
            <p className="text-white">Option {phoneResult.suggestion + 1}</p>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-millionaire-gold mb-4">Lifelines</h3>
      <div className="space-y-3">
        {Object.entries(lifelines).map(([type, available]) => (
          <div key={type} className="space-y-2">
            <button
              onClick={() => onUseLifeline(type)}
              disabled={!available || isLifelineUsed(type)}
              className={`w-full p-3 rounded-lg flex items-center justify-between transition-all ${
                available && !isLifelineUsed(type)
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white'
                  : available && isLifelineUsed(type)
                  ? 'bg-gray-600 text-gray-300 cursor-not-allowed'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{getLifelineIcon(type)}</span>
                <span className="font-medium">{getLifelineName(type)}</span>
              </div>
              <div className="text-right">
                {available && !isLifelineUsed(type) ? (
                  <span className="text-sm bg-white/20 px-2 py-1 rounded">Available</span>
                ) : available && isLifelineUsed(type) ? (
                  <span className="text-sm bg-yellow-500/20 text-yellow-300 px-2 py-1 rounded">Used</span>
                ) : (
                  <span className="text-sm bg-red-500/20 text-red-300 px-2 py-1 rounded">Unavailable</span>
                )}
              </div>
            </button>
            
            {/* Show lifeline result if used */}
            {isLifelineUsed(type) && renderLifelineResult(type)}
          </div>
        ))}
      </div>
      
      <div className="mt-4 p-3 bg-white/5 rounded text-sm text-gray-400">
        <p className="text-center">
          💡 Lifelines can only be used once per game!
        </p>
      </div>
    </div>
  );
};

export default LifelineButtons; 