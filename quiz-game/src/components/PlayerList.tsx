import React from 'react';
import { Player } from '../types/game';

interface PlayerListProps {
  players: Player[];
}

const PlayerList: React.FC<PlayerListProps> = ({ players }) => {
  const sortedPlayers = [...players].sort((a, b) => b.money - a.money);

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-millionaire-gold mb-4 text-center">
        👥 Players ({players.length}/8)
      </h3>
      
      <div className="space-y-2">
        {sortedPlayers.map((player, index) => (
          <div key={player.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="text-2xl">{player.avatar}</div>
              <div>
                <p className="text-white font-medium truncate max-w-24">{player.name}</p>
                <p className="text-xs text-gray-400">Q{player.currentQuestion + 1}</p>
              </div>
            </div>
            
            <div className="text-right">
              <p className="text-millionaire-gold font-bold">
                ${player.money.toLocaleString()}
              </p>
              <p className="text-xs text-gray-400">#{index + 1}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Empty slots */}
      {players.length < 8 && (
        <div className="mt-4">
          <p className="text-sm text-gray-400 text-center mb-2">
            Waiting for players...
          </p>
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 8 - players.length }).map((_, index) => (
              <div key={index} className="bg-white/5 p-2 rounded text-center">
                <div className="text-gray-500 text-lg">?</div>
                <p className="text-xs text-gray-500">Empty</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PlayerList; 