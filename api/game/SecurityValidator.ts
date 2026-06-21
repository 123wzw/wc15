import { GameState, CellPosition, Player } from '../../shared/types';
import { GameEngine } from './GameEngine';

export class SecurityValidator {
  private stateHashes: Map<string, string> = new Map();

  recordState(roomId: string, state: GameState): void {
    const hash = GameEngine.getStateHash(state);
    this.stateHashes.set(roomId, hash);
  }

  validateStateIntegrity(roomId: string, state: GameState): boolean {
    const expectedHash = this.stateHashes.get(roomId);
    if (!expectedHash) return true;
    
    const actualHash = GameEngine.getStateHash(state);
    return expectedHash === actualHash;
  }

  validateTurn(state: GameState, playerId: string): { valid: boolean; message?: string } {
    const player = state.players.find(p => p.id === playerId);
    if (!player) {
      return { valid: false, message: '玩家不存在' };
    }

    if (state.status !== 'playing') {
      return { valid: false, message: '游戏尚未开始' };
    }

    if (player.team !== state.currentTurn) {
      return { valid: false, message: '当前不是你的回合' };
    }

    return { valid: true };
  }

  validateCellClick(
    state: GameState,
    playerId: string,
    row: number,
    col: number
  ): { valid: boolean; message?: string } {
    if (row < 0 || row > 4 || col < 0 || col > 4) {
      return { valid: false, message: '无效的棋盘位置' };
    }

    const cell = state.board[row][col];
    const player = state.players.find(p => p.id === playerId);
    if (!player) {
      return { valid: false, message: '玩家不存在' };
    }

    if (state.selectedCell) {
      const selectedCell = state.board[state.selectedCell.row][state.selectedCell.col];
      const selectedPiece = selectedCell.piece;

      if (!selectedPiece || !selectedPiece.revealed || selectedPiece.owner !== player.team) {
        return { valid: false, message: '选中的棋子无效' };
      }

      if (!GameEngine.canMove(selectedPiece)) {
        return { valid: false, message: '该棋子不能移动' };
      }

      if (row === state.selectedCell.row && col === state.selectedCell.col) {
        return { valid: true };
      }

      if (!GameEngine.isAdjacent(state.selectedCell, { row, col })) {
        return { valid: false, message: '只能移动到相邻格子' };
      }

      if (cell.piece && cell.piece.revealed && cell.piece.owner === player.team) {
        return { valid: false, message: '不能移动到己方棋子上' };
      }

      if (cell.piece && !cell.piece.revealed) {
        return { valid: false, message: '不能移动到未翻开的棋子上' };
      }

      return { valid: true };
    } else {
      if (!cell.piece) {
        return { valid: false, message: '该位置没有棋子' };
      }

      if (cell.piece.revealed) {
        if (cell.piece.owner !== player.team) {
          return { valid: false, message: '不能选中对方的棋子' };
        }
        if (!GameEngine.canMove(cell.piece)) {
          return { valid: false, message: '该棋子不能移动' };
        }
      }

      return { valid: true };
    }
  }

  validateReveal(
    state: GameState,
    row: number,
    col: number
  ): { valid: boolean; message?: string } {
    const cell = state.board[row][col];
    
    if (!cell.piece) {
      return { valid: false, message: '该位置没有棋子' };
    }

    if (cell.piece.revealed) {
      return { valid: false, message: '该棋子已经翻开' };
    }

    return { valid: true };
  }

  validateMove(
    state: GameState,
    from: CellPosition,
    to: CellPosition,
    playerTeam: 'red' | 'blue'
  ): { valid: boolean; message?: string } {
    const fromCell = state.board[from.row][from.col];
    const toCell = state.board[to.row][to.col];
    const piece = fromCell.piece;

    if (!piece) {
      return { valid: false, message: '起始位置没有棋子' };
    }

    if (!piece.revealed) {
      return { valid: false, message: '不能移动未翻开的棋子' };
    }

    if (piece.owner !== playerTeam) {
      return { valid: false, message: '不能移动对方的棋子' };
    }

    if (!GameEngine.canMove(piece)) {
      return { valid: false, message: '该棋子不能移动' };
    }

    if (!GameEngine.isAdjacent(from, to)) {
      return { valid: false, message: '只能移动到相邻格子' };
    }

    if (toCell.piece && toCell.piece.owner === playerTeam) {
      return { valid: false, message: '不能移动到己方棋子上' };
    }

    if (toCell.piece && !toCell.piece.revealed) {
      return { valid: false, message: '不能移动到未翻开的棋子上' };
    }

    return { valid: true };
  }

  logAction(roomId: string, playerId: string, action: string, data: unknown): void {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] Room: ${roomId}, Player: ${playerId}, Action: ${action}`, JSON.stringify(data));
  }
}
