import { GameState, Player, Move, Piece, Cell, PIECE_CONFIG } from '../../shared/types';
import { GameEngine } from './GameEngine';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface GameRecord {
  recordId: string;
  roomId: string;
  players: { nickname: string; team: 'red' | 'blue' }[];
  startTime: number;
  endTime: number;
  winner: 'red' | 'blue' | null;
  winReason: string;
  initialBoard: Cell[][];
  moveHistory: Move[];
  totalMoves: number;
}

export class GameRecordStorage {
  private records: Map<string, GameRecord> = new Map();
  private storageDir: string;

  constructor() {
    this.storageDir = path.join(__dirname, '..', '..', 'data', 'records');
    this.ensureStorageDir();
    this.loadFromDisk();
  }

  private ensureStorageDir(): void {
    if (!fs.existsSync(this.storageDir)) {
      fs.mkdirSync(this.storageDir, { recursive: true });
    }
  }

  private loadFromDisk(): void {
    try {
      const files = fs.readdirSync(this.storageDir);
      for (const file of files) {
        if (file.endsWith('.json')) {
          try {
            const data = fs.readFileSync(path.join(this.storageDir, file), 'utf-8');
            const record: GameRecord = JSON.parse(data);
            this.records.set(record.recordId, record);
          } catch {
            // skip corrupted
          }
        }
      }
      console.log(`Loaded ${this.records.size} game records from disk`);
    } catch {
      // no records yet
    }
  }

  private saveToDisk(record: GameRecord): void {
    try {
      const filePath = path.join(this.storageDir, `${record.recordId}.json`);
      fs.writeFileSync(filePath, JSON.stringify(record), 'utf-8');
    } catch (err) {
      console.error('Failed to save game record:', err);
    }
  }

  saveGame(
    roomId: string,
    players: Player[],
    initialBoard: Cell[][],
    moveHistory: Move[],
    startTime: number,
    winner: 'red' | 'blue' | null,
    winReason: string
  ): GameRecord {
    const recordId = GameEngine.generateId();
    const record: GameRecord = {
      recordId,
      roomId,
      players: players.map(p => ({ nickname: p.nickname, team: p.team })),
      startTime,
      endTime: Date.now(),
      winner,
      winReason,
      initialBoard: initialBoard.map(row =>
        row.map(cell => ({
          ...cell,
          piece: cell.piece ? { ...cell.piece } : null,
        }))
      ),
      moveHistory: moveHistory.map(m => ({
        ...m,
        from: { ...m.from },
        to: m.to ? { ...m.to } : undefined,
        piece: m.piece ? { ...m.piece } : undefined,
        capturedPiece: m.capturedPiece ? { ...m.capturedPiece } : undefined,
      })),
      totalMoves: moveHistory.length,
    };

    this.records.set(recordId, record);
    this.saveToDisk(record);
    console.log(`Game record saved: ${recordId} (${record.totalMoves} moves)`);
    return record;
  }

  getRecord(recordId: string): GameRecord | undefined {
    return this.records.get(recordId);
  }

  getRecordList(): {
    recordId: string;
    players: { nickname: string; team: 'red' | 'blue' }[];
    startTime: number;
    endTime: number;
    winner: 'red' | 'blue' | null;
    totalMoves: number;
  }[] {
    const list = [];
    for (const [id, record] of this.records) {
      list.push({
        recordId: id,
        players: record.players,
        startTime: record.startTime,
        endTime: record.endTime,
        winner: record.winner,
        totalMoves: record.totalMoves,
      });
    }
    return list.sort((a, b) => b.endTime - a.endTime);
  }

  static replayUpTo(record: GameRecord, step: number): Cell[][] {
    let board = record.initialBoard.map(row =>
      row.map(cell => ({
        ...cell,
        piece: cell.piece ? { ...cell.piece, revealed: false } : null,
      }))
    );

    const movesToApply = record.moveHistory.slice(0, step);
    for (const move of movesToApply) {
      board = this.applyMove(board, move);
    }

    return board;
  }

  private static applyMove(board: Cell[][], move: Move): Cell[][] {
    const newBoard = board.map(row =>
      row.map(cell => ({ ...cell, piece: cell.piece ? { ...cell.piece } : null }))
    );

    if (move.type === 'reveal') {
      const cell = newBoard[move.from.row][move.from.col];
      if (cell.piece) {
        cell.piece = { ...cell.piece, revealed: true };
        if (move.piece) {
          cell.piece.type = move.piece.type;
          cell.piece.rank = move.piece.rank;
          cell.piece.owner = move.piece.owner;
        }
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

      const attacker = { ...move.piece };
      const defender = { ...move.capturedPiece };
      const result = GameEngine.resolveCombat(attacker, defender);

      if (result.bothDie) {
        fromCell.piece = null;
        toCell.piece = null;
      } else if (result.attackerWins) {
        toCell.piece = attacker;
        fromCell.piece = null;
      } else {
        fromCell.piece = null;
      }
    }

    return newBoard;
  }

  static exportToText(record: GameRecord): string {
    const lines: string[] = [];
    const dateStr = (ts: number) =>
      new Date(ts).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });

    lines.push('╔══════════════════════════════════════╗');
    lines.push('║       暗棋对战 · 棋谱记录            ║');
    lines.push('╚══════════════════════════════════════╝');
    lines.push('');
    lines.push(`对局ID: ${record.recordId}`);
    lines.push(`房间号: ${record.roomId}`);
    lines.push(`开始时间: ${dateStr(record.startTime)}`);
    lines.push(`结束时间: ${dateStr(record.endTime)}`);
    const duration = Math.round((record.endTime - record.startTime) / 1000);
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    lines.push(`对局时长: ${minutes}分${seconds}秒`);
    lines.push('');

    const redPlayer = record.players.find(p => p.team === 'red');
    const bluePlayer = record.players.find(p => p.team === 'blue');
    lines.push(`红方: ${redPlayer?.nickname || '未知'}`);
    lines.push(`蓝方: ${bluePlayer?.nickname || '未知'}`);
    lines.push('');

    if (record.winner) {
      const winnerName =
        record.winner === 'red' ? redPlayer?.nickname : bluePlayer?.nickname;
      lines.push(
        `胜方: ${record.winner === 'red' ? '红方' : '蓝方'} (${winnerName})`
      );
      lines.push(`胜因: ${record.winReason}`);
    }
    lines.push('');

    lines.push('── 棋谱 ──────────────────────────────');
    lines.push('');

    let moveNum = 1;
    let currentTurn: 'red' | 'blue' = 'red';
    for (const move of record.moveHistory) {
      const teamStr = currentTurn === 'red' ? '红' : '蓝';
      const playerName =
        currentTurn === 'red' ? redPlayer?.nickname : bluePlayer?.nickname;
      const posStr = move.to
        ? `(${move.from.row},${move.from.col})→(${move.to.row},${move.to.col})`
        : `(${move.from.row},${move.from.col})`;

      let actionStr = '';
      if (move.type === 'reveal') {
        const pieceSymbol = move.piece
          ? PIECE_CONFIG[move.piece.type]?.symbol || '?'
          : '?';
        actionStr = `翻棋 ${posStr} → ${pieceSymbol}`;
      } else if (move.type === 'move') {
        const pieceSymbol = move.piece
          ? PIECE_CONFIG[move.piece.type]?.symbol || '?'
          : '?';
        actionStr = `${pieceSymbol} 移动 ${posStr}`;
      } else if (move.type === 'capture') {
        const attackerSymbol = move.piece
          ? PIECE_CONFIG[move.piece.type]?.symbol || '?'
          : '?';
        const defenderSymbol = move.capturedPiece
          ? PIECE_CONFIG[move.capturedPiece.type]?.symbol || '?'
          : '?';
        actionStr = `${attackerSymbol} 吃 ${defenderSymbol} ${posStr}`;
      }

      const timeStr = new Date(move.timestamp).toLocaleTimeString('zh-CN', {
        timeZone: 'Asia/Shanghai',
        hour12: false,
      });
      lines.push(
        `  ${String(moveNum).padStart(3)}. [${teamStr}] ${playerName} ${actionStr}  (${timeStr})`
      );

      moveNum++;
      currentTurn = currentTurn === 'red' ? 'blue' : 'red';
    }

    lines.push('');
    lines.push('── 总计 ──────────────────────────────');
    lines.push(`总步数: ${record.totalMoves}`);
    lines.push('');

    return lines.join('\n');
  }
}
