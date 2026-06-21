import { create } from 'zustand';
import { GameState, Player, CellPosition } from '../../shared/types';

interface GameStore {
  socket: ReturnType<typeof import('socket.io-client').io> | null;
  setSocket: (socket: ReturnType<typeof import('socket.io-client').io> | null) => void;
  
  roomId: string | null;
  playerId: string | null;
  nickname: string;
  setRoomId: (id: string | null) => void;
  setPlayerId: (id: string | null) => void;
  setNickname: (name: string) => void;
  
  players: Player[];
  gameState: GameState | null;
  setPlayers: (players: Player[]) => void;
  setGameState: (state: GameState | null) => void;
  
  errorMessage: string | null;
  showError: (message: string) => void;
  clearError: () => void;
  
  isGameOver: boolean;
  winner: 'red' | 'blue' | null;
  winReason: string | null;
  setGameOver: (winner: 'red' | 'blue', reason: string) => void;
  resetGame: () => void;
  
  roomList: { roomId: string; players: number; status: string }[];
  setRoomList: (rooms: { roomId: string; players: number; status: string }[]) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  socket: null,
  setSocket: (socket) => set({ socket }),
  
  roomId: null,
  playerId: null,
  nickname: '',
  setRoomId: (id) => set({ roomId: id }),
  setPlayerId: (id) => set({ playerId: id }),
  setNickname: (name) => set({ nickname: name }),
  
  players: [],
  gameState: null,
  setPlayers: (players) => set({ players }),
  setGameState: (state) => set({ gameState: state }),
  
  errorMessage: null,
  showError: (message) => set({ errorMessage: message }),
  clearError: () => set({ errorMessage: null }),
  
  isGameOver: false,
  winner: null,
  winReason: null,
  setGameOver: (winner, reason) => set({ isGameOver: true, winner, winReason: reason }),
  resetGame: () => set({
    gameState: null,
    isGameOver: false,
    winner: null,
    winReason: null,
  }),
  
  roomList: [],
  setRoomList: (rooms) => set({ roomList: rooms }),
}));

export const getCurrentPlayer = (): Player | undefined => {
  const state = useGameStore.getState();
  return state.players.find(p => p.id === state.playerId);
};

export const getPlayerTeam = (): 'red' | 'blue' | undefined => {
  const player = getCurrentPlayer();
  return player?.team;
};
