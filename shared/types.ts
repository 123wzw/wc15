export enum PieceType {
  COMMANDER = 'commander',
  GENERAL = 'general',
  DIVISION = 'division',
  BRIGADE = 'brigade',
  REGIMENT = 'regiment',
  BATTALION = 'battalion',
  COMPANY = 'company',
  PLATOON = 'platoon',
  ENGINEER = 'engineer',
  BOMB = 'bomb',
  MINE = 'mine',
  FLAG = 'flag',
}

export const PIECE_CONFIG: Record<PieceType, { name: string; rank: number; count: number; canMove: boolean; symbol: string }> = {
  [PieceType.COMMANDER]: { name: '司令', rank: 1, count: 1, canMove: true, symbol: '司' },
  [PieceType.GENERAL]: { name: '军长', rank: 2, count: 1, canMove: true, symbol: '军' },
  [PieceType.DIVISION]: { name: '师长', rank: 3, count: 1, canMove: true, symbol: '师' },
  [PieceType.BRIGADE]: { name: '旅长', rank: 4, count: 1, canMove: true, symbol: '旅' },
  [PieceType.REGIMENT]: { name: '团长', rank: 5, count: 1, canMove: true, symbol: '团' },
  [PieceType.BATTALION]: { name: '营长', rank: 6, count: 1, canMove: true, symbol: '营' },
  [PieceType.COMPANY]: { name: '连长', rank: 7, count: 1, canMove: true, symbol: '连' },
  [PieceType.PLATOON]: { name: '排长', rank: 8, count: 1, canMove: true, symbol: '排' },
  [PieceType.ENGINEER]: { name: '工兵', rank: 9, count: 1, canMove: true, symbol: '工' },
  [PieceType.BOMB]: { name: '炸弹', rank: 0, count: 1, canMove: true, symbol: '炸' },
  [PieceType.MINE]: { name: '地雷', rank: 0, count: 1, canMove: false, symbol: '雷' },
  [PieceType.FLAG]: { name: '军旗', rank: 0, count: 1, canMove: false, symbol: '旗' },
};

export interface Piece {
  id: string;
  type: PieceType;
  owner: 'red' | 'blue';
  revealed: boolean;
  rank: number;
}

export interface Cell {
  row: number;
  col: number;
  piece: Piece | null;
}

export interface Player {
  id: string;
  nickname: string;
  team: 'red' | 'blue';
  isReady: boolean;
  connected: boolean;
}

export interface Move {
  playerId: string;
  type: 'reveal' | 'move' | 'capture';
  from: { row: number; col: number };
  to?: { row: number; col: number };
  piece?: Piece;
  capturedPiece?: Piece;
  timestamp: number;
}

export interface GameState {
  roomId: string;
  players: Player[];
  board: Cell[][];
  currentTurn: 'red' | 'blue';
  status: 'waiting' | 'playing' | 'finished';
  selectedCell: { row: number; col: number } | null;
  moveHistory: Move[];
  capturedPieces: {
    red: Piece[];
    blue: Piece[];
  };
  winner?: 'red' | 'blue';
  winReason?: string;
}

export interface ClientToServerEvents {
  'create-room': (data: { nickname: string }) => void;
  'join-room': (data: { roomId: string; nickname: string }) => void;
  'player-ready': (data: { roomId: string; playerId: string }) => void;
  'cell-click': (data: { roomId: string; playerId: string; row: number; col: number }) => void;
  'leave-room': (data: { roomId: string; playerId: string }) => void;
}

export interface ServerToClientEvents {
  'room-created': (data: { roomId: string; playerId: string }) => void;
  'player-joined': (data: { players: Player[]; roomId: string }) => void;
  'game-start': (data: GameState) => void;
  'game-state': (data: GameState) => void;
  'invalid-move': (data: { message: string }) => void;
  'game-over': (data: { winner: 'red' | 'blue'; reason: string }) => void;
  'error': (data: { message: string }) => void;
  'room-list': (data: { roomId: string; players: number; status: string }[]) => void;
}

export type CellPosition = { row: number; col: number };
