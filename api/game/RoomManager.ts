import { GameInstance } from './GameInstance';
import { SecurityValidator } from './SecurityValidator';
import { Player } from '../../shared/types';

export class RoomManager {
  private rooms: Map<string, GameInstance> = new Map();
  private socketToRoom: Map<string, { roomId: string; playerId: string }> = new Map();
  private security: SecurityValidator = new SecurityValidator();

  generateRoomId(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 4; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  createRoom(): { roomId: string; game: GameInstance } {
    let roomId: string;
    do {
      roomId = this.generateRoomId();
    } while (this.rooms.has(roomId));

    const game = new GameInstance(roomId, this.security);
    this.rooms.set(roomId, game);
    return { roomId, game };
  }

  getRoom(roomId: string): GameInstance | undefined {
    return this.rooms.get(roomId);
  }

  addSocketToRoom(socketId: string, roomId: string, playerId: string): void {
    this.socketToRoom.set(socketId, { roomId, playerId });
  }

  removeSocket(socketId: string): { roomId: string; playerId: string } | undefined {
    const info = this.socketToRoom.get(socketId);
    this.socketToRoom.delete(socketId);
    return info;
  }

  getSocketInfo(socketId: string): { roomId: string; playerId: string } | undefined {
    return this.socketToRoom.get(socketId);
  }

  getRoomList(): { roomId: string; players: number; status: string }[] {
    const list: { roomId: string; players: number; status: string }[] = [];
    for (const [roomId, game] of this.rooms) {
      const state = game.getState();
      if (state.status !== 'finished') {
        list.push({
          roomId,
          players: state.players.filter(p => p.connected).length,
          status: state.status,
        });
      }
    }
    return list;
  }

  cleanupRoom(roomId: string): void {
    const game = this.rooms.get(roomId);
    if (!game) return;

    const state = game.getState();
    const connectedPlayers = state.players.filter(p => p.connected);
    
    if (connectedPlayers.length === 0) {
      setTimeout(() => {
        const currentGame = this.rooms.get(roomId);
        if (currentGame) {
          const currentState = currentGame.getState();
          if (currentState.players.filter(p => p.connected).length === 0) {
            this.rooms.delete(roomId);
          }
        }
      }, 60000);
    }
  }

  getPlayerInRoom(roomId: string, playerId: string): Player | undefined {
    const game = this.rooms.get(roomId);
    if (!game) return undefined;
    
    const state = game.getState();
    return state.players.find(p => p.id === playerId);
  }
}
