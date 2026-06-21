import React from 'react';
import { Player } from '../../shared/types';
import { Crown, Circle, Check, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface PlayerInfoProps {
  players: Player[];
  currentTurn: 'red' | 'blue';
  myTeam?: 'red' | 'blue';
}

export const PlayerInfo: React.FC<PlayerInfoProps> = ({ players, currentTurn, myTeam }) => {
  const getTeamColor = (team: 'red' | 'blue') => {
    return team === 'red' ? 'text-red-500' : 'text-blue-500';
  };

  const getTeamBg = (team: 'red' | 'blue', isActive: boolean) => {
    if (!isActive) return 'bg-gray-800/50';
    return team === 'red' ? 'bg-red-900/30 border-red-500' : 'bg-blue-900/30 border-blue-500';
  };

  return (
    <div className="grid grid-cols-2 gap-4 w-full">
      {players.map((player, index) => {
        const isActive = currentTurn === player.team && player.connected;
        const isMe = myTeam === player.team;
        
        return (
          <div
            key={player.id}
            className={cn(
              'relative p-4 rounded-xl border-2 transition-all duration-300',
              getTeamBg(player.team, isActive),
              isActive ? 'shadow-lg scale-105' : 'opacity-70'
            )}
          >
            {isMe && (
              <div className="absolute -top-2 -right-2 bg-yellow-500 text-black text-xs px-2 py-0.5 rounded-full font-bold">
                我
              </div>
            )}
            
            <div className="flex items-center gap-3">
              <div className={cn(
                'w-10 h-10 rounded-full flex items-center justify-center',
                player.team === 'red' ? 'bg-red-600' : 'bg-blue-600'
              )}>
                {index === 0 ? <Crown className="w-5 h-5 text-yellow-300" /> : <Circle className="w-5 h-5 text-gray-300" />}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className={cn('font-bold truncate', getTeamColor(player.team))}>
                  {player.nickname}
                </div>
                <div className="text-xs text-gray-400">
                  {player.team === 'red' ? '红方' : '蓝方'}
                </div>
              </div>
              
              <div className="flex items-center gap-1">
                {player.isReady ? (
                  <span className="text-green-400 text-xs flex items-center gap-1">
                    <Check className="w-4 h-4" /> 准备
                  </span>
                ) : (
                  <span className="text-yellow-400 text-xs">等待中</span>
                )}
              </div>
            </div>
            
            {isActive && (
              <div className="mt-2 flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                <span className="text-xs text-green-400">思考中...</span>
              </div>
            )}
            
            {!player.connected && (
              <div className="absolute inset-0 bg-black/60 rounded-xl flex items-center justify-center">
                <span className="text-red-400 text-sm flex items-center gap-1">
                  <X className="w-4 h-4" /> 已断开
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
