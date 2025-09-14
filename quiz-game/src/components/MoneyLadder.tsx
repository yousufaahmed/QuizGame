import React from 'react';
import { GUARANTEED_AMOUNTS } from '../types/game';

interface MoneyLadderProps {
  currentQuestion: number;
  moneyLadder: number[];
  playerMoney?: number;
}

const MoneyLadder: React.FC<MoneyLadderProps> = ({ currentQuestion, moneyLadder, playerMoney }) => {
  const formatMoney = (amount: number) => {
    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(1)}M`;
    } else if (amount >= 1000) {
      return `$${(amount / 1000).toFixed(0)}K`;
    }
    return `$${amount}`;
  };

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-millionaire-gold mb-4 text-center">
        💰 Money Ladder
      </h3>
      
      <div className="space-y-1">
        {moneyLadder.map((amount, index) => {
          const isCurrent = index === currentQuestion;
          const isPassed = index < currentQuestion;
          const isGuaranteed = GUARANTEED_AMOUNTS.includes(amount);
          const isPlayerMoney = playerMoney && amount === playerMoney;
          
          let className = 'money-ladder p-2 rounded text-right';
          
          if (isCurrent) {
            className += ' current bg-millionaire-gold/20 border border-millionaire-gold';
          } else if (isPassed) {
            className += ' passed bg-millionaire-green/10';
          } else {
            className += ' future';
          }

          if (isGuaranteed) {
            className += ' font-bold';
          }

          if (isPlayerMoney) {
            className += ' ring-2 ring-millionaire-blue';
          }

          return (
            <div key={index} className={className}>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">#{index + 1}</span>
                <div className="text-right">
                  <div className="font-mono">
                    {formatMoney(amount)}
                  </div>
                  {isGuaranteed && (
                    <div className="text-xs text-yellow-400">Guaranteed</div>
                  )}
                  {isCurrent && (
                    <div className="text-xs text-millionaire-gold animate-pulse">Current</div>
                  )}
                  {isPlayerMoney && (
                    <div className="text-xs text-millionaire-blue">Your Money</div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {playerMoney && (
        <div className="mt-4 p-3 bg-millionaire-blue/20 border border-millionaire-blue rounded">
          <p className="text-sm text-gray-400">Your Winnings</p>
          <p className="text-millionaire-gold font-bold text-lg">
            {formatMoney(playerMoney)}
          </p>
        </div>
      )}
    </div>
  );
};

export default MoneyLadder; 