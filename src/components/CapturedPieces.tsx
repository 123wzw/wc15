import React from 'react';
import { Piece, PIECE_CONFIG } from '../../shared/types';
import { ChessPiece } from './ChessPiece';
import { Skull } from 'lucide-react';

interface CapturedPiecesProps {
  capturedPieces: {
    red: Piece[];
    blue: Piece[];
  };
  myTeam?: 'red' | 'blue';
}

export const CapturedPieces: React.FC<CapturedPiecesProps> = ({ capturedPieces, myTeam }) => {
  const myCaptures = myTeam === 'red' ? capturedPieces.blue : capturedPieces.red;
  const opponentCaptures = myTeam === 'red' ? capturedPieces.red : capturedPieces.blue;

  const getPieceCount = (pieces: Piece[]) => {
    const count: Record<string, number> = {};
    pieces.forEach(p => {
      if (p.type) {
        count[p.type] = (count[p.type] || 0) + 1;
      }
    });
    return count;
  };

  const myCount = getPieceCount(myCaptures);
  const opponentCount = getPieceCount(opponentCaptures);

  const renderPieceList = (count: Record<string, number>) => {
    return Object.entries(count).map(([type, num]) => {
      const config = PIECE_CONFIG[type as keyof typeof PIECE_CONFIG];
      if (!config) return null;
      return (
        <div key={type} className="flex items-center gap-1">
          <span className="text-xs text-gray-400">{config.name}</span>
          <span className="text-xs font-bold text-yellow-500">×{num}</span>
        </div>
      );
    });
  };

  return (
    <div className="space-y-4 w-full">
      <div className="bg-gray-800/50 rounded-xl p-4 border border-green-900/50">
        <div className="flex items-center gap-2 mb-3">
          <Skull className="w-4 h-4 text-green-400" />
          <span className="text-sm font-bold text-green-400">我吃掉的棋子</span>
          <span className="text-xs text-gray-500">({myCaptures.length})</span>
        </div>
        <div className="flex flex-wrap gap-3">
          {myCaptures.length === 0 ? (
            <span className="text-xs text-gray-500">暂无</span>
          ) : (
            renderPieceList(myCount)
          )}
        </div>
      </div>
      
      <div className="bg-gray-800/50 rounded-xl p-4 border border-red-900/50">
        <div className="flex items-center gap-2 mb-3">
          <Skull className="w-4 h-4 text-red-400" />
          <span className="text-sm font-bold text-red-400">被吃掉的棋子</span>
          <span className="text-xs text-gray-500">({opponentCaptures.length})</span>
        </div>
        <div className="flex flex-wrap gap-3">
          {opponentCaptures.length === 0 ? (
            <span className="text-xs text-gray-500">暂无</span>
          ) : (
            renderPieceList(opponentCount)
          )}
        </div>
      </div>
    </div>
  );
};
