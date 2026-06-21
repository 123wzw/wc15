import React from 'react';
import { CellPosition } from '../../shared/types';
import { ChessPiece } from './ChessPiece';
import { useGameStore, getPlayerTeam } from '../store/useGameStore';
import { cn } from '../lib/utils';

interface GameBoardProps {
  onCellClick: (row: number, col: number) => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({ onCellClick }) => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);
  const players = useGameStore((s) => s.players);

  if (!gameState) return null;

  const currentPlayer = players.find((p) => p.id === playerId);
  const myTeam = currentPlayer?.team;
  const myTurn = myTeam === gameState.currentTurn && gameState.status === 'playing';

  const serverSelectedCell = gameState.selectedCell;

  const getLastMovePosition = (): CellPosition | null => {
    if (gameState.moveHistory.length === 0) return null;
    const lastMove = gameState.moveHistory[gameState.moveHistory.length - 1];
    return lastMove.to || lastMove.from;
  };

  const lastMovePos = getLastMovePosition();

  const handleCellClick = (row: number, col: number) => {
    if (gameState.status !== 'playing') return;
    onCellClick(row, col);
  };

  return (
    <div className="relative">
      <div
        className="grid grid-cols-5 gap-1.5 sm:gap-2 p-3 sm:p-4 rounded-xl"
        style={{
          background: 'linear-gradient(145deg, #1a3d2a 0%, #0d2818 100%)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
          border: '3px solid #8b7355',
          width: 'min(90vw, 560px)',
        }}
      >
        {gameState.board.map((row, rowIndex) =>
          row.map((cell, colIndex) => {
            const isSelected =
              serverSelectedCell?.row === rowIndex && serverSelectedCell?.col === colIndex;
            const isLastMove =
              lastMovePos?.row === rowIndex && lastMovePos?.col === colIndex;

            return (
              <div
                key={`${rowIndex}-${colIndex}`}
                className={cn(
                  'relative flex items-center justify-center aspect-square rounded-md transition-all duration-200',
                  myTurn ? 'cursor-pointer' : 'cursor-default'
                )}
                style={{
                  background: 'linear-gradient(145deg, #2d5a3d 0%, #1a4028 100%)',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.3)',
                  border: isSelected
                    ? '2px solid #d4af37'
                    : '1px solid rgba(139, 115, 85, 0.4)',
                }}
                onClick={() => handleCellClick(rowIndex, colIndex)}
              >
                <ChessPiece
                  piece={cell.piece}
                  isSelected={isSelected}
                  isLastMove={isLastMove}
                  disabled={!myTurn}
                />
              </div>
            );
          })
        )}
      </div>

      <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 px-4 py-1 bg-yellow-600 text-white text-xs font-bold rounded-full">
        5×5 棋盘
      </div>
    </div>
  );
};
