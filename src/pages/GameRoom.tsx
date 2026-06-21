import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import { useGameStore, getPlayerTeam } from '../store/useGameStore';
import { GameBoard } from '../components/GameBoard';
import { PlayerInfo } from '../components/PlayerInfo';
import { CapturedPieces } from '../components/CapturedPieces';
import { Trophy, Home, Copy, Check, AlertTriangle, Swords } from 'lucide-react';
import { cn } from '../lib/utils';

export const GameRoom: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { connect } = useSocket();
  const socket = useGameStore((s) => s.socket);
  const gameState = useGameStore((s) => s.gameState);
  const players = useGameStore((s) => s.players);
  const playerId = useGameStore((s) => s.playerId);
  const currentRoomId = useGameStore((s) => s.roomId);
  const errorMessage = useGameStore((s) => s.errorMessage);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const winner = useGameStore((s) => s.winner);
  const winReason = useGameStore((s) => s.winReason);
  const resetGame = useGameStore((s) => s.resetGame);

  const [copied, setCopied] = useState(false);

  const currentPlayer = players.find((p) => p.id === playerId);
  const myTeam = currentPlayer?.team;
  const myTurn = myTeam === gameState?.currentTurn && gameState?.status === 'playing';

  useEffect(() => {
    connect();
  }, [connect]);

  useEffect(() => {
    if (!playerId && roomId) {
      navigate('/');
    }
  }, [playerId, roomId, navigate]);

  const handleCellClick = (row: number, col: number) => {
    if (!socket || !currentRoomId || !playerId) return;
    if (!myTurn) return;
    socket.emit('cell-click', { roomId: currentRoomId, playerId, row, col });
  };

  const handleReady = () => {
    if (!socket || !currentRoomId || !playerId) return;
    socket.emit('player-ready', { roomId: currentRoomId, playerId });
  };

  const handleBackToLobby = () => {
    if (socket && currentRoomId && playerId) {
      socket.emit('leave-room', { roomId: currentRoomId, playerId });
    }
    resetGame();
    navigate('/');
  };

  const handleCopyRoomId = () => {
    if (currentRoomId) {
      navigator.clipboard.writeText(currentRoomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isAmReady = currentPlayer?.isReady;
  const isWaiting = gameState?.status === 'waiting';

  if (!gameState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <div className="text-gray-400">加载中...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center p-4 relative overflow-hidden">
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          background: `
            radial-gradient(ellipse at 20% 20%, rgba(13, 51, 32, 0.8) 0%, transparent 50%),
            radial-gradient(ellipse at 80% 80%, rgba(30, 64, 175, 0.4) 0%, transparent 50%),
            linear-gradient(180deg, #0a0a0a 0%, #1a1a2e 100%)
          `,
        }}
      />

      <div className="relative z-10 w-full max-w-6xl">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={handleBackToLobby}
            className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 hover:bg-gray-700/50 rounded-lg text-gray-300 transition-colors"
          >
            <Home className="w-4 h-4" />
            返回大厅
          </button>
          
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 bg-gray-800/50 rounded-lg flex items-center gap-2">
              <span className="text-gray-400 text-sm">房间号:</span>
              <span className="text-yellow-400 font-mono font-bold tracking-wider">{currentRoomId}</span>
              <button
                onClick={handleCopyRoomId}
                className="p-1 hover:bg-gray-700 rounded transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-gray-400" />}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-3 space-y-4">
            <PlayerInfo
              players={players}
              currentTurn={gameState.currentTurn}
              myTeam={myTeam}
            />
            
            {isWaiting && (
              <div className="bg-gray-800/50 rounded-xl p-6 border border-yellow-500/30">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-yellow-500/20 flex items-center justify-center">
                    <Swords className="w-8 h-8 text-yellow-500" />
                  </div>
                  <h3 className="text-lg font-bold text-yellow-400 mb-2">等待开始</h3>
                  <p className="text-sm text-gray-400 mb-4">
                    {players.length < 2 ? '等待对手加入...' : '双方准备就绪后开始'}
                  </p>
                  {!isAmReady && (
                    <button
                      onClick={handleReady}
                      className="w-full py-3 px-6 bg-gradient-to-r from-green-600 to-green-800 hover:from-green-500 hover:to-green-700 text-white font-bold rounded-xl transition-all duration-200 transform hover:scale-105 active:scale-95"
                    >
                      准备开始
                    </button>
                  )}
                  {isAmReady && (
                    <div className="text-green-400 font-bold flex items-center justify-center gap-2">
                      <Check className="w-5 h-5" />
                      已准备
                    </div>
                  )}
                </div>
              </div>
            )}

            {!isWaiting && (
              <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                <div className="text-center mb-3">
                  <div className={cn(
                    'text-lg font-bold',
                    myTurn ? 'text-green-400' : 'text-gray-400'
                  )}>
                    {myTurn ? '你的回合' : '对手回合'}
                  </div>
                </div>
                <div className="flex justify-center gap-2">
                  <div className={cn(
                    'w-3 h-3 rounded-full transition-all duration-300',
                    gameState.currentTurn === 'red' ? 'bg-red-500 shadow-lg shadow-red-500/50' : 'bg-gray-700'
                  )} />
                  <div className={cn(
                    'w-3 h-3 rounded-full transition-all duration-300',
                    gameState.currentTurn === 'blue' ? 'bg-blue-500 shadow-lg shadow-blue-500/50' : 'bg-gray-700'
                  )} />
                </div>
              </div>
            )}

            {!isWaiting && (
              <CapturedPieces
                capturedPieces={gameState.capturedPieces}
                myTeam={myTeam}
              />
            )}
          </div>

          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="relative">
              <GameBoard onCellClick={handleCellClick} />
              
              {errorMessage && (
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
                  <div className="bg-red-600/90 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
                    <AlertTriangle className="w-5 h-5" />
                    {errorMessage}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 text-center">
              <div className="text-sm text-gray-500">
                {isWaiting 
                  ? '等待双方准备就绪' 
                  : myTurn
                    ? '点击未翻开的棋子翻棋，或点击已翻开的己方棋子移动'
                    : '等待对手操作...'
                }
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
              <h3 className="text-sm font-bold text-gray-300 mb-4">棋子说明</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-400">司令 (1)</span>
                  <span className="text-gray-500">最大，除地雷外</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">工兵 (9)</span>
                  <span className="text-gray-500">可吃地雷</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">炸弹</span>
                  <span className="text-gray-500">与任何棋同归于尽</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">地雷</span>
                  <span className="text-gray-500">不能移动</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">军旗</span>
                  <span className="text-gray-500">被吃则输，不能移动</span>
                </div>
              </div>
            </div>

            <div className="mt-4 bg-gray-800/50 rounded-xl p-4 border border-gray-700">
              <h3 className="text-sm font-bold text-gray-300 mb-3">对战记录</h3>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {gameState.moveHistory.length === 0 ? (
                  <div className="text-xs text-gray-500 text-center py-4">暂无记录</div>
                ) : (
                  [...gameState.moveHistory].reverse().map((move, index) => {
                    const movePlayer = players.find(p => p.id === move.playerId);
                    const actionText = move.type === 'reveal' 
                      ? `翻棋`
                      : move.type === 'move'
                        ? '移动'
                        : '吃子';
                    const posText = move.to 
                      ? `(${move.from.row},${move.from.col})→(${move.to.row},${move.to.col})`
                      : `(${move.from.row},${move.from.col})`;
                    
                    return (
                      <div 
                        key={index}
                        className="text-xs py-2 px-2 rounded bg-gray-900/50 flex justify-between items-center"
                      >
                        <span className={movePlayer?.team === 'red' ? 'text-red-400' : 'text-blue-400'}>
                          {movePlayer?.nickname}
                        </span>
                        <span className="text-gray-400">{actionText}</span>
                        <span className="text-gray-500 font-mono">{posText}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {isGameOver && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-gray-900 rounded-3xl p-8 max-w-md w-full mx-4 border-2 border-yellow-500/50 shadow-2xl">
            <div className="text-center">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-yellow-500 to-amber-700 flex items-center justify-center shadow-2xl shadow-yellow-500/30">
                <Trophy className="w-12 h-12 text-yellow-100" />
              </div>
              
              <h2 className="text-3xl font-bold mb-2">
                {winner === myTeam ? (
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-500">
                    胜利！
                  </span>
                ) : (
                  <span className="text-gray-400">失败</span>
                )}
              </h2>
              
              <p className="text-gray-400 mb-6">{winReason}</p>
              
              <div className="flex gap-3">
                <button
                  onClick={handleBackToLobby}
                  className="flex-1 py-3 px-6 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-xl transition-all duration-200"
                >
                  返回大厅
                </button>
                <button
                  onClick={handleBackToLobby}
                  className="flex-1 py-3 px-6 bg-gradient-to-r from-yellow-600 to-amber-700 hover:from-yellow-500 hover:to-amber-600 text-white font-bold rounded-xl transition-all duration-200"
                >
                  再来一局
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
