import { Cell, Move, PIECE_CONFIG, Piece } from '../../shared/types';
import { GameEngine } from '../../../api/game/GameEngine';

export interface ReplayState {
  board: Cell[][];
  currentStep: number;
  totalSteps: number;
  capturedPieces: { red: Piece[]; blue: Piece[] };
}

export function createInitialBoard(allPieces: Piece[]): Cell[][] {
  const board: Cell[][] = [];
  for (let row = 0; row < 5; row++) {
    board[row] = [];
    for (let col = 0; col < 5; col++) {
      board[row][col] = { row, col, piece: null };
    }
  }

  let idx = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      if (idx < allPieces.length) {
        board[row][col] = {
          row,
          col,
          piece: { ...allPieces[idx], revealed: false },
        };
        idx++;
      }
    }
  }

  return board;
}

export function replayUpTo(
  initialBoard: Cell[][],
  moveHistory: Move[],
  step: number
): { board: Cell[][]; capturedPieces: { red: Piece[]; blue: Piece[] } } {
  let board = initialBoard.map(row =>
    row.map(cell => ({
      ...cell,
      piece: cell.piece ? { ...cell.piece, revealed: false } : null,
    }))
  );

  const capturedPieces: { red: Piece[]; blue: Piece[] } = { red: [], blue: [] };

  const stepsToApply = Math.min(step, moveHistory.length);
  for (let i = 0; i < stepsToApply; i++) {
    const move = moveHistory[i];
    board = applyMove(board, move, capturedPieces);
  }

  return { board, capturedPieces };
}

function applyMove(
  board: Cell[][],
  move: Move,
  capturedPieces: { red: Piece[]; blue: Piece[] }
): Cell[][] {
  const newBoard = board.map(row =>
    row.map(cell => ({ ...cell, piece: cell.piece ? { ...cell.piece } : null }))
  );

  if (move.type === 'reveal') {
    const cell = newBoard[move.from.row][move.from.col];
    if (cell.piece && move.piece) {
      cell.piece = {
        ...cell.piece,
        revealed: true,
        type: move.piece.type,
        rank: move.piece.rank,
        owner: move.piece.owner,
      };
    }
  } else if (move.type === 'move' && move.to) {
    const fromCell = newBoard[move.from.row][move.from.col];
    const toCell = newBoard[move.to.row][move.to.col];
    if (fromCell.piece && !toCell.piece) {
      toCell.piece = { ...fromCell.piece };
      fromCell.piece = null;
    }
  } else if (move.type === 'capture' && move.to && move.piece && move.capturedPiece) {
    const fromCell = newBoard[move.from.row][move.from.col];
    const toCell = newBoard[move.to.row][move.to.col];

    const attacker = { ...move.piece, revealed: true };
    const defender = { ...move.capturedPiece, revealed: true };

    const result = GameEngine.resolveCombat(attacker, defender);

    if (result.bothDie) {
      capturedPieces[defender.owner].push(defender);
      capturedPieces[attacker.owner].push(attacker);
      fromCell.piece = null;
      toCell.piece = null;
    } else if (result.attackerWins) {
      capturedPieces[defender.owner].push(defender);
      toCell.piece = attacker;
      fromCell.piece = null;
    } else {
      capturedPieces[attacker.owner].push(attacker);
      fromCell.piece = null;
    }
  }

  return newBoard;
}

export function getMoveDescription(move: Move, playerNickname?: string): string {
  const name = playerNickname || '玩家';
  const posStr = move.to
    ? `(${move.from.row},${move.from.col})→(${move.to.row},${move.to.col})`
    : `(${move.from.row},${move.from.col})`;

  if (move.type === 'reveal') {
    const symbol = move.piece ? PIECE_CONFIG[move.piece.type]?.symbol || '?' : '?';
    const teamName = move.piece?.owner === 'red' ? '红' : '蓝';
    return `${name} 翻棋 ${posStr} → ${teamName}${symbol}`;
  }
  if (move.type === 'move') {
    const symbol = move.piece ? PIECE_CONFIG[move.piece.type]?.symbol || '?' : '?';
    return `${name} ${symbol} 移动 ${posStr}`;
  }
  if (move.type === 'capture') {
    const aSymbol = move.piece ? PIECE_CONFIG[move.piece.type]?.symbol || '?' : '?';
    const dSymbol = move.capturedPiece ? PIECE_CONFIG[move.capturedPiece.type]?.symbol || '?' : '?';
    return `${name} ${aSymbol} 吃 ${dSymbol} ${posStr}`;
  }
  return `${name} 操作 ${posStr}`;
}
