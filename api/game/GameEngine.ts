import { PieceType, PIECE_CONFIG, Piece, Cell, GameState, Move, CellPosition } from '../../shared/types';
import crypto from 'crypto';

export class GameEngine {
  static generateId(): string {
    return crypto.randomUUID();
  }

  static createPieces(owner: 'red' | 'blue'): Piece[] {
    const pieces: Piece[] = [];
    
    for (const type of Object.values(PieceType)) {
      const config = PIECE_CONFIG[type];
      for (let i = 0; i < config.count; i++) {
        pieces.push({
          id: this.generateId(),
          type,
          owner,
          revealed: false,
          rank: config.rank,
        });
      }
    }
    
    return pieces;
  }

  static shuffle<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  static createBoard(): Cell[][] {
    const board: Cell[][] = [];
    for (let row = 0; row < 5; row++) {
      board[row] = [];
      for (let col = 0; col < 5; col++) {
        board[row][col] = { row, col, piece: null };
      }
    }
    return board;
  }

  static setupBoard(): Cell[][] {
    const redPieces = this.createPieces('red');
    const bluePieces = this.createPieces('blue');
    const allPieces = this.shuffle([...redPieces, ...bluePieces]);
    
    const board = this.createBoard();
    let pieceIndex = 0;
    
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        if (pieceIndex < allPieces.length) {
          board[row][col].piece = allPieces[pieceIndex++];
        }
      }
    }
    
    return board;
  }

  static isAdjacent(pos1: CellPosition, pos2: CellPosition): boolean {
    const rowDiff = Math.abs(pos1.row - pos2.row);
    const colDiff = Math.abs(pos1.col - pos2.col);
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
  }

  static canMove(piece: Piece): boolean {
    return PIECE_CONFIG[piece.type].canMove;
  }

  static resolveCombat(attacker: Piece, defender: Piece): { attackerWins: boolean; bothDie: boolean } {
    if (attacker.type === PieceType.BOMB || defender.type === PieceType.BOMB) {
      return { attackerWins: false, bothDie: true };
    }

    if (defender.type === PieceType.MINE) {
      if (attacker.type === PieceType.ENGINEER) {
        return { attackerWins: true, bothDie: false };
      }
      return { attackerWins: false, bothDie: true };
    }

    if (defender.type === PieceType.FLAG) {
      return { attackerWins: true, bothDie: false };
    }

    if (attacker.rank < defender.rank) {
      return { attackerWins: true, bothDie: false };
    } else if (attacker.rank > defender.rank) {
      return { attackerWins: false, bothDie: false };
    } else {
      return { attackerWins: false, bothDie: true };
    }
  }

  static sanitizeStateForPlayer(state: GameState, playerTeam: 'red' | 'blue'): GameState {
    const isCurrentTurn = state.currentTurn === playerTeam;

    const sanitizedBoard = state.board.map(row =>
      row.map(cell => {
        if (!cell.piece || cell.piece.revealed) {
          return { ...cell, piece: cell.piece ? { ...cell.piece } : null };
        }
        return {
          ...cell,
          piece: {
            ...cell.piece,
            type: '' as PieceType,
            rank: 0,
          },
        };
      })
    );

    const sanitizedCaptured = {
      red: state.capturedPieces.red.map(p => ({ ...p })),
      blue: state.capturedPieces.blue.map(p => ({ ...p })),
    };

    return {
      ...state,
      players: state.players.map(p => ({ ...p })),
      board: sanitizedBoard,
      selectedCell: isCurrentTurn ? (state.selectedCell ? { ...state.selectedCell } : null) : null,
      capturedPieces: sanitizedCaptured,
      moveHistory: state.moveHistory.map(m => ({
        ...m,
        from: { ...m.from },
        to: m.to ? { ...m.to } : undefined,
        piece: m.piece ? { ...m.piece } : undefined,
        capturedPiece: m.capturedPiece ? { ...m.capturedPiece } : undefined,
      })),
    };
  }

  static checkGameOver(state: GameState): { isOver: boolean; winner?: 'red' | 'blue'; reason?: string } {
    let redPieces = 0;
    let bluePieces = 0;
    let redFlagAlive = false;
    let blueFlagAlive = false;
    let redMovable = false;
    let blueMovable = false;

    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        const piece = state.board[row][col].piece;
        if (!piece) continue;

        if (piece.owner === 'red') {
          redPieces++;
          if (piece.type === PieceType.FLAG) redFlagAlive = true;
          if (piece.revealed && this.canMove(piece)) redMovable = true;
        } else {
          bluePieces++;
          if (piece.type === PieceType.FLAG) blueFlagAlive = true;
          if (piece.revealed && this.canMove(piece)) blueMovable = true;
        }
      }
    }

    if (!redFlagAlive) {
      return { isOver: true, winner: 'blue', reason: '军旗被吃' };
    }
    if (!blueFlagAlive) {
      return { isOver: true, winner: 'red', reason: '军旗被吃' };
    }

    if (redPieces === 0) {
      return { isOver: true, winner: 'blue', reason: '棋子被全部消灭' };
    }
    if (bluePieces === 0) {
      return { isOver: true, winner: 'red', reason: '棋子被全部消灭' };
    }

    if (state.currentTurn === 'red' && !redMovable) {
      return { isOver: true, winner: 'blue', reason: '红方无棋子可移动' };
    }
    if (state.currentTurn === 'blue' && !blueMovable) {
      return { isOver: true, winner: 'red', reason: '蓝方无棋子可移动' };
    }

    return { isOver: false };
  }

  static getStateHash(state: GameState): string {
    const hash = crypto.createHash('sha256');
    hash.update(JSON.stringify({
      board: state.board,
      currentTurn: state.currentTurn,
      moveCount: state.moveHistory.length,
    }));
    return hash.digest('hex');
  }

  static recordMove(
    state: GameState,
    playerId: string,
    type: 'reveal' | 'move' | 'capture',
    from: CellPosition,
    to?: CellPosition,
    piece?: Piece,
    capturedPiece?: Piece
  ): Move {
    return {
      playerId,
      type,
      from,
      to,
      piece,
      capturedPiece,
      timestamp: Date.now(),
    };
  }
}
