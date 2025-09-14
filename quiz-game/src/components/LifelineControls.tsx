import React from 'react';

interface LifelineControlsProps {
  onUseLifeline: (lifelineType: string) => void;
  lifelineResults: {
    fiftyFifty?: number[];
    askAudience?: { [option: number]: number };
    phoneFriend?: { playerId: string; suggestion: number };
  };
}

const LifelineControls: React.FC<LifelineControlsProps> = ({ 
  onUseLifeline, 
  lifelineResults 
}) => {
  const lifelineTypes = [
    { key: 'fiftyFifty', name: '50:50', icon: '🎯', description: 'Remove two wrong answers' },
    { key: 'askAudience', name: 'Ask Audience', icon: '👥', description: 'Get audience vote results' },
    { key: 'phoneFriend', name: 'Phone Friend', icon: '📞', description: 'Get friend\'s suggestion' }
  ];

  const getLifelineResult = (type: string) => {
    const result = lifelineResults[type as keyof typeof lifelineResults];
    
    if (!result) return null;

    switch (type) {
      case 'fiftyFifty':
        const fiftyFiftyResult = result as number[];
        return (
          <div className="mt-2 p-2 bg-blue-500/20 border border-blue-500/50 rounded text-sm">
            <p className="text-blue-300 mb-1">50:50 Applied:</p>
            <p className="text-white">Options {fiftyFiftyResult.map(i => i + 1).join(' & ')} remain</p>
          </div>
        );
      
      case 'askAudience':
        const audienceResult = result as { [option: number]: number };
        const totalVotes = Object.values(audienceResult).reduce((sum, votes) => sum + votes, 0);
        return (
          <div className="mt-2 p-2 bg-green-500/20 border border-green-500/50 rounded text-sm">
            <p className="text-green-300 mb-1">Audience Results:</p>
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
            <p className="text-purple-300 mb-1">Friend's Advice:</p>
            <p className="text-white">Suggests Option {phoneResult.suggestion + 1}</p>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-millionaire-gold mb-4">Lifeline Controls</h3>
      <div className="space-y-3">
        {lifelineTypes.map((lifeline) => (
          <div key={lifeline.key} className="space-y-2">
            <button
              onClick={() => onUseLifeline(lifeline.key)}
              className="w-full p-3 rounded-lg bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white transition-all"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{lifeline.icon}</span>
                <div className="text-left">
                  <p className="font-medium">{lifeline.name}</p>
                  <p className="text-xs text-orange-200">{lifeline.description}</p>
                </div>
              </div>
            </button>
            
            {/* Show lifeline result if used */}
            {lifelineResults[lifeline.key as keyof typeof lifelineResults] && 
              getLifelineResult(lifeline.key)}
          </div>
        ))}
      </div>
      
      <div className="mt-4 p-3 bg-white/5 rounded text-sm text-gray-400">
        <p className="text-center">
          🎮 Use these lifelines to help players or add excitement!
        </p>
      </div>
    </div>
  );
};

export default LifelineControls; 