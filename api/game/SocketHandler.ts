import { Server, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { RoomManager } from './RoomManager';
import { ClientToServerEvents, ServerToClientEvents } from '../../shared/types';
import { GameEngine } from './GameEngine';
import { GameRecordStorage } from './GameRecordStorage';

export class SocketHandler {
  private io: Server<ClientToServerEvents, ServerToClientEvents>;
  private roomManager: RoomManager;
  private recordStorage: GameRecordStorage;

  constructor(httpServer: HTTPServer, recordStorage: GameRecordStorage) {
    this.io = new Server(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
    });
    this.roomManager = new RoomManager();
    this.recordStorage = recordStorage;
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.io.on('connection', (socket: Socket) => {
      console.log('Client connected:', socket.id);

      this.io.emit('room-list', this.roomManager.getRoomList());

      socket.on('create-room', (data) => {
        try {
          this.handleCreateRoom(socket, data.nickname);
        } catch (err) {
          console.error('create-room error:', err);
          socket.emit('error', { message: '创建房间失败' });
        }
      });

      socket.on('join-room', (data) => {
        try {
          this.handleJoinRoom(socket, data.roomId, data.nickname);
        } catch (err) {
          console.error('join-room error:', err);
          socket.emit('error', { message: '加入房间失败' });
        }
      });

      socket.on('player-ready', (data) => {
        try {
          this.handlePlayerReady(socket, data.roomId, data.playerId);
        } catch (err) {
          console.error('player-ready error:', err);
          socket.emit('error', { message: '准备失败' });
        }
      });

      socket.on('cell-click', (data) => {
        try {
          this.handleCellClick(socket, data.roomId, data.playerId, data.row, data.col);
        } catch (err) {
          console.error('cell-click error:', err);
          socket.emit('error', { message: '操作失败，请重试' });
        }
      });

      socket.on('leave-room', (data) => {
        try {
          this.handleLeaveRoom(socket, data.roomId, data.playerId);
        } catch (err) {
          console.error('leave-room error:', err);
        }
      });

      socket.on('disconnect', () => {
        try {
          this.handleDisconnect(socket);
        } catch (err) {
          console.error('disconnect error:', err);
        }
      });
    });
  }

  private handleCreateRoom(socket: Socket, nickname: string): void {
    const { roomId, game } = this.roomManager.createRoom();
    const playerId = GameEngine.generateId();

    const player = game.addPlayer(playerId, nickname);
    if (!player) {
      socket.emit('error', { message: '无法创建房间' });
      return;
    }

    this.roomManager.addSocketToRoom(socket.id, roomId, playerId);
    socket.join(roomId);

    game.setCallbacks(
      () => this.broadcastState(roomId),
      (winner, reason) => this.handleGameOver(roomId, winner, reason)
    );

    socket.emit('room-created', { roomId, playerId });
    this.io.emit('room-list', this.roomManager.getRoomList());
    this.broadcastPlayerList(roomId);
  }

  private handleJoinRoom(socket: Socket, roomId: string, nickname: string): void {
    const game = this.roomManager.getRoom(roomId);
    if (!game) {
      socket.emit('error', { message: '房间不存在' });
      return;
    }

    const state = game.getState();
    if (state.players.length >= 2) {
      socket.emit('error', { message: '房间已满' });
      return;
    }

    const playerId = GameEngine.generateId();
    const player = game.addPlayer(playerId, nickname);
    if (!player) {
      socket.emit('error', { message: '无法加入房间' });
      return;
    }

    this.roomManager.addSocketToRoom(socket.id, roomId, playerId);
    socket.join(roomId);

    game.setCallbacks(
      () => this.broadcastState(roomId),
      (winner, reason) => this.handleGameOver(roomId, winner, reason)
    );

    socket.emit('room-created', { roomId, playerId });
    this.io.emit('room-list', this.roomManager.getRoomList());
    this.broadcastPlayerList(roomId);
  }

  private handlePlayerReady(socket: Socket, roomId: string, playerId: string): void {
    const game = this.roomManager.getRoom(roomId);
    if (!game) {
      socket.emit('error', { message: '房间不存在' });
      return;
    }

    const player = this.roomManager.getPlayerInRoom(roomId, playerId);
    if (!player) {
      socket.emit('error', { message: '玩家不存在' });
      return;
    }

    game.setPlayerReady(playerId);

    const state = game.getState();
    if (state.status === 'playing') {
      this.broadcastState(roomId);
    }
    this.broadcastPlayerList(roomId);
  }

  private handleCellClick(socket: Socket, roomId: string, playerId: string, row: number, col: number): void {
    const game = this.roomManager.getRoom(roomId);
    if (!game) {
      socket.emit('error', { message: '房间不存在' });
      return;
    }

    const result = game.handleCellClick(playerId, row, col);
    if (!result.success) {
      socket.emit('invalid-move', { message: result.message || '无效操作' });
    }
  }

  private handleLeaveRoom(socket: Socket, roomId: string, playerId: string): void {
    const game = this.roomManager.getRoom(roomId);
    if (game) {
      game.removePlayer(playerId);
      this.roomManager.cleanupRoom(roomId);
    }

    this.roomManager.removeSocket(socket.id);
    socket.leave(roomId);
    this.broadcastPlayerList(roomId);
    this.io.emit('room-list', this.roomManager.getRoomList());
  }

  private handleDisconnect(socket: Socket): void {
    console.log('Client disconnected:', socket.id);
    const info = this.roomManager.removeSocket(socket.id);
    if (info) {
      const game = this.roomManager.getRoom(info.roomId);
      if (game) {
        game.removePlayer(info.playerId);
        this.roomManager.cleanupRoom(info.roomId);
        this.broadcastPlayerList(info.roomId);
      }
    }
    this.io.emit('room-list', this.roomManager.getRoomList());
  }

  private handleGameOver(roomId: string, winner: 'red' | 'blue', reason: string): void {
    const game = this.roomManager.getRoom(roomId);
    if (game) {
      const state = game.getState();
      if (state.status === 'finished') {
        this.recordStorage.saveGame(
          roomId,
          state.players,
          game.getInitialBoard(),
          state.moveHistory,
          game.getStartTime(),
          winner,
          reason
        );
      }
    }

    this.broadcastState(roomId);
    this.io.to(roomId).emit('game-over', { winner, reason });
    this.io.emit('room-list', this.roomManager.getRoomList());
  }

  private broadcastPlayerList(roomId: string): void {
    const game = this.roomManager.getRoom(roomId);
    if (!game) return;

    const state = game.getState();
    this.io.to(roomId).emit('player-joined', {
      players: state.players,
      roomId,
    });
  }

  private broadcastState(roomId: string): void {
    const game = this.roomManager.getRoom(roomId);
    if (!game) return;

    const sockets = this.io.sockets.adapter.rooms.get(roomId);
    if (!sockets) return;

    for (const socketId of sockets) {
      const socketInfo = this.roomManager.getSocketInfo(socketId);
      if (!socketInfo) continue;

      const player = this.roomManager.getPlayerInRoom(roomId, socketInfo.playerId);
      if (!player) continue;

      const sanitizedState = game.getSanitizedState(player.team);
      this.io.to(socketId).emit('game-state', sanitizedState);
    }
  }
}
