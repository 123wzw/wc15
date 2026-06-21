import React from 'react';
import { Piece, PIECE_CONFIG } from '../../shared/types';
import { cn } from '../lib/utils';

interface ChessPieceProps {
  piece: Piece | null;
  isSelected?: boolean;
  isLastMove?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}

export const ChessPiece: React.FC<ChessPieceProps> = ({
  piece,
  isSelected,
  isLastMove,
  onClick,
  disabled,
}) => {
  if (!piece) {
    return (
      <div
        className={cn(
          'w-full h-full rounded-md transition-all duration-200',
          onClick && !disabled ? 'cursor-pointer hover:bg-emerald-900/30' : ''
        )}
        onClick={disabled ? undefined : onClick}
      />
    );
  }

  if (!piece.revealed) {
    return (
      <div
        className={cn(
          'w-full h-full relative rounded-md cursor-pointer transition-all duration-300 transform',
          isSelected ? 'ring-2 ring-yellow-400 scale-105' : '',
          'bg-gradient-to-br from-amber-800 to-amber-950',
          'border-2 border-amber-600',
          'shadow-lg hover:shadow-xl',
          'hover:scale-105',
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        )}
        onClick={disabled ? undefined : onClick}
        style={{
          boxShadow: isSelected 
            ? '0 0 20px rgba(212, 175, 55, 0.6), inset 0 2px 4px rgba(255,255,255,0.1)' 
            : '0 4px 6px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.1)',
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-3/4 h-3/4 rounded border-2 border-amber-500/50 flex items-center justify-center">
            <span className="text-amber-400 font-bold text-lg sm:text-xl">?</span>
          </div>
        </div>
        <div 
          className="absolute inset-0 rounded-md opacity-20"
          style={{
            background: 'repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(0,0,0,0.1) 2px, rgba(0,0,0,0.1) 4px)',
          }}
        />
      </div>
    );
  }

  const config = PIECE_CONFIG[piece.type];
  if (!config) {
    return (
      <div
        className={cn(
          'w-full h-full relative rounded-md cursor-pointer transition-all duration-200',
          'bg-gradient-to-br from-gray-700 to-gray-900',
          'border-2 border-gray-500',
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        )}
        onClick={disabled ? undefined : onClick}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-gray-300 font-bold text-sm">?</span>
        </div>
      </div>
    );
  }

  const ownerColors = {
    red: {
      bg: 'from-red-700 to-red-900',
      border: 'border-red-500',
      text: 'text-red-100',
      glow: 'rgba(196, 30, 58, 0.6)',
    },
    blue: {
      bg: 'from-blue-700 to-blue-900',
      border: 'border-blue-500',
      text: 'text-blue-100',
      glow: 'rgba(30, 64, 175, 0.6)',
    },
  };

  const colors = ownerColors[piece.owner];

  return (
    <div
      className={cn(
        'w-full h-full relative rounded-md cursor-pointer transition-all duration-200 transform',
        `bg-gradient-to-br ${colors.bg}`,
        `border-2 ${colors.border}`,
        isSelected ? 'ring-2 ring-yellow-400 scale-105' : '',
        isLastMove ? 'ring-2 ring-yellow-300/70' : '',
        'shadow-lg hover:shadow-xl',
        'hover:scale-105',
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      )}
      onClick={disabled ? undefined : onClick}
      style={{
        boxShadow: isSelected 
          ? `0 0 20px ${colors.glow}, inset 0 2px 4px rgba(255,255,255,0.1)` 
          : '0 4px 6px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.1)',
      }}
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-0">
        <span className={cn('font-bold', colors.text, 'text-sm sm:text-lg leading-none')}>
          {config.symbol}
        </span>
        <span className={cn('text-[8px] sm:text-[10px] opacity-80 leading-none', colors.text)}>
          {config.name}
        </span>
      </div>
      <div 
        className="absolute inset-0 rounded-md opacity-20"
        style={{
          background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 50%, rgba(0,0,0,0.1) 100%)',
        }}
      />
    </div>
  );
};
