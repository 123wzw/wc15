import { GameState, Player, CellPosition, Piece, Move, Cell } from '../../shared/types';
import { GameEngine } from './GameEngine';
import { SecurityValidator } from './SecurityValidator';

export class GameInstance {
  private state: GameState;
  private security: SecurityValidator;
  private onStateChange?: () => void;
  private onGameOver?: (winner: 'red' | 'blue', reason: string) => void;
  private _initialBoard: Cell[][] = [];
  private _startTime: number = 0;

  constructor(roomId: string, security: SecurityValidator) {
    this.security = security;
    this.state = {
      roomId,
      players: [],
      board: GameEngine.createBoard(),
      currentTurn: 'red',
      status: 'waiting',
      selectedCell: null,
      moveHistory: [],
      capturedPieces: {
        red: [],
        blue: [],
      },
    };
  }

  getState(): GameState {
    return this.deepCloneState(this.state);
  }

  private deepCloneState(state: GameState): GameState {
    return {
      ...state,
      players: state.players.map(p => ({ ...p })),
      board: state.board.map(row =>
        row.map(cell => ({
          ...cell,
          piece: cell.piece ? { ...cell.piece } : null,
        }))
      ),
      selectedCell: state.selectedCell ? { ...state.selectedCell } : null,
      moveHistory: state.moveHistory.map(m => ({
        ...m,
        from: { ...m.from },
        to: m.to ? { ...m.to } : undefined,
        piece: m.piece ? { ...m.piece } : undefined,
        capturedPiece: m.capturedPiece ? { ...m.capturedPiece } : undefined,
      })),
      capturedPieces: {
        red: state.capturedPieces.red.map(p => ({ ...p })),
        blue: state.capturedPieces.blue.map(p => ({ ...p })),
      },
    };
  }

  setCallbacks(
    onStateChange: () => void,
    onGameOver: (winner: 'red' | 'blue', reason: string) => void
  ): void {
    this.onStateChange = onStateChange;
    this.onGameOver = onGameOver;
  }

  addPlayer(playerId: string, nickname: string): Player | null {
    if (this.state.players.length >= 2) {
      return null;
    }

    const team: 'red' | 'blue' = this.state.players.length === 0 ? 'red' : 'blue';
    const player: Player = {
      id: playerId,
      nickname,
      team,
      isReady: false,
      connected: true,
    };

    this.state.players.push(player);
    this.notifyStateChange();
    return player;
  }

  removePlayer(playerId: string): void {
    const player = this.state.players.find(p => p.id === playerId);
    if (player) {
      player.connected = false;
    }
    this.notifyStateChange();
  }

  setPlayerReady(playerId: string): boolean {
    const player = this.state.players.find(p => p.id === playerId);
    if (!player) return false;

    player.isReady = true;

    if (this.state.players.length === 2 && this.state.players.every(p => p.isReady)) {
      this.startGame();
    } else {
      this.notifyStateChange();
    }

    return true;
  }

  private startGame(): void {
    this.state.board = GameEngine.setupBoard();
    this.state.status = 'playing';
    this.state.currentTurn = Math.random() > 0.5 ? 'red' : 'blue';
    this.state.selectedCell = null;
    this.state.moveHistory = [];
    this.state.capturedPieces = { red: [], blue: [] };
    this._initialBoard = this.state.board.map(row =>
      row.map(cell => ({ ...cell, piece: cell.piece ? { ...cell.piece } : null }))
    );
    this._startTime = Date.now();
    this.security.recordState(this.state.roomId, this.state);
    this.notifyStateChange();
  }

  handleCellClick(playerId: string, row: number, col: number): { success: boolean; message?: string; revealedPiece?: Piece } {
    try {
      const turnValidation = this.security.validateTurn(this.state, playerId);
      if (!turnValidation.valid) {
        return { success: false, message: turnValidation.message };
      }

      const clickValidation = this.security.validateCellClick(this.state, playerId, row, col);
      if (!clickValidation.valid) {
        return { success: false, message: clickValidation.message };
      }

      this.security.logAction(this.state.roomId, playerId, 'cell-click', { row, col });

      const cell = this.state.board[row][col];
      const player = this.state.players.find(p => p.id === playerId);
      if (!player) {
        return { success: false, message: '玩家不存在' };
      }

      if (this.state.selectedCell) {
        if (row === this.state.selectedCell.row && col === this.state.selectedCell.col) {
          this.state.selectedCell = null;
          this.notifyStateChange();
          return { success: true };
        }

        return this.handleMove(playerId, this.state.selectedCell, { row, col });
      } else {
        if (cell.piece && !cell.piece.revealed) {
          return this.handleReveal(playerId, row, col);
        }

        if (cell.piece && cell.piece.revealed && cell.piece.owner === player.team && GameEngine.canMove(cell.piece)) {
          this.state.selectedCell = { row, col };
          this.notifyStateChange();
          return { success: true };
        }

        return { success: false, message: '无效的操作' };
      }
    } catch (err) {
      console.error('handleCellClick error:', err);
      return { success: false, message: '操作异常，请重试' };
    }
  }

  private handleReveal(playerId: string, row: number, col: number): { success: boolean; message?: string; revealedPiece?: Piece } {
    const validation = this.security.validateReveal(this.state, row, col);
    if (!validation.valid) {
      return { success: false, message: validation.message };
    }

    if (!this.security.validateStateIntegrity(this.state.roomId, this.state)) {
      return { success: false, message: '状态不一致，请刷新页面' };
    }

    const cell = this.state.board[row][col];
    if (!cell.piece) {
      return { success: false, message: '该位置没有棋子' };
    }

    cell.piece.revealed = true;
    const revealedPiece = { ...cell.piece };

    const move = GameEngine.recordMove(
      this.state,
      playerId,
      'reveal',
      { row, col },
      undefined,
      { ...cell.piece }
    );
    this.state.moveHistory.push(move);

    this.endTurn();
    return { success: true, revealedPiece };
  }

  private handleMove(playerId: string, from: CellPosition, to: CellPosition): { success: boolean; message?: string; revealedPiece?: Piece } {
    const player = this.state.players.find(p => p.id === playerId);
    if (!player) {
      return { success: false, message: '玩家不存在' };
    }

    const validation = this.security.validateMove(this.state, from, to, player.team);
    if (!validation.valid) {
      this.state.selectedCell = null;
      this.notifyStateChange();
      return { success: false, message: validation.message };
    }

    if (!this.security.validateStateIntegrity(this.state.roomId, this.state)) {
      return { success: false, message: '状态不一致，请刷新页面' };
    }

    const fromCell = this.state.board[from.row][from.col];
    const toCell = this.state.board[to.row][to.col];
    const movingPiece = fromCell.piece!;

    if (!toCell.piece) {
      toCell.piece = movingPiece;
      fromCell.piece = null;

      const move = GameEngine.recordMove(
        this.state,
        playerId,
        'move',
        from,
        to,
        { ...movingPiece }
      );
      this.state.moveHistory.push(move);

      this.state.selectedCell = null;
      this.endTurn();
      return { success: true };
    }

    if (!toCell.piece.revealed) {
      this.state.selectedCell = null;
      this.notifyStateChange();
      return { success: false, message: '不能攻击未翻开的棋子' };
    }

    return this.handleCapture(playerId, from, to);
  }

  private handleCapture(playerId: string, from: CellPosition, to: CellPosition): { success: boolean; message?: string; revealedPiece?: Piece } {
    const player = this.state.players.find(p => p.id === playerId);
    if (!player) {
      return { success: false, message: '玩家不存在' };
    }

    const fromCell = this.state.board[from.row][from.col];
    const toCell = this.state.board[to.row][to.col];
    const attacker = fromCell.piece!;
    const defender = toCell.piece!;

    const result = GameEngine.resolveCombat(attacker, defender);

    const move: Move = {
      playerId,
      type: 'capture',
      from,
      to,
      piece: { ...attacker },
      capturedPiece: { ...defender },
      timestamp: Date.now(),
    };
    this.state.moveHistory.push(move);

    if (result.bothDie) {
      this.state.capturedPieces[defender.owner].push({ ...defender });
      this.state.capturedPieces[attacker.owner].push({ ...attacker });
      fromCell.piece = null;
      toCell.piece = null;
    } else if (result.attackerWins) {
      this.state.capturedPieces[defender.owner].push({ ...defender });
      toCell.piece = attacker;
      fromCell.piece = null;
    } else {
      this.state.capturedPieces[attacker.owner].push({ ...attacker });
      fromCell.piece = null;
    }

    this.state.selectedCell = null;
    this.endTurn();
    return { success: true };
  }

  private endTurn(): void {
    const gameOver = GameEngine.checkGameOver(this.state);
    
    if (gameOver.isOver && gameOver.winner && gameOver.reason) {
      this.state.status = 'finished';
      this.state.winner = gameOver.winner;
      this.state.winReason = gameOver.reason;
      this.security.recordState(this.state.roomId, this.state);
      this.notifyStateChange();
      
      if (this.onGameOver) {
        this.onGameOver(gameOver.winner, gameOver.reason);
      }
      return;
    }

    this.state.currentTurn = this.state.currentTurn === 'red' ? 'blue' : 'red';
    this.security.recordState(this.state.roomId, this.state);
    this.notifyStateChange();
  }

  private notifyStateChange(): void {
    if (this.onStateChange) {
      this.onStateChange();
    }
  }

  getSanitizedState(playerTeam: 'red' | 'blue'): GameState {
    return GameEngine.sanitizeStateForPlayer(this.state, playerTeam);
  }

  getInitialBoard(): Cell[][] {
    return this._initialBoard.map(row =>
      row.map(cell => ({ ...cell, piece: cell.piece ? { ...cell.piece } : null }))
    );
  }

  getStartTime(): number {
    return this._startTime;
  }
}
