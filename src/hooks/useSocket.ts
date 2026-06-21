import { useEffect, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useGameStore } from '../store/useGameStore';
import { ClientToServerEvents, ServerToClientEvents } from '../../shared/types';

const SERVER_URL = '/';

export const useSocket = () => {
  const {
    setSocket,
    setRoomId,
    setPlayerId,
    setPlayers,
    setGameState,
    setGameOver,
    showError,
    setRoomList,
    socket: existingSocket,
  } = useGameStore();

  const connect = useCallback(() => {
    if (existingSocket) return;

    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('Connected to server');
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from server');
    });

    socket.on('room-created', (data) => {
      setRoomId(data.roomId);
      setPlayerId(data.playerId);
    });

    socket.on('player-joined', (data) => {
      setPlayers(data.players);
    });

    socket.on('game-start', (state) => {
      setGameState(state);
    });

    socket.on('game-state', (state) => {
      setGameState(state);
    });

    socket.on('invalid-move', (data) => {
      showError(data.message);
      setTimeout(() => useGameStore.getState().clearError(), 2000);
    });

    socket.on('game-over', (data) => {
      setGameOver(data.winner, data.reason);
    });

    socket.on('error', (data) => {
      showError(data.message);
      setTimeout(() => useGameStore.getState().clearError(), 3000);
    });

    socket.on('room-list', (data) => {
      setRoomList(data);
    });

    setSocket(socket);
  }, [existingSocket, setSocket, setRoomId, setPlayerId, setPlayers, setGameState, setGameOver, showError, setRoomList]);

  const disconnect = useCallback(() => {
    if (existingSocket) {
      existingSocket.disconnect();
      setSocket(null);
    }
  }, [existingSocket, setSocket]);

  useEffect(() => {
    return () => {
      if (existingSocket) {
        existingSocket.disconnect();
      }
    };
  }, [existingSocket]);

  return { connect, disconnect };
};
