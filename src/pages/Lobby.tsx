import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import { useGameStore } from '../store/useGameStore';
import { Swords, Users, Plus, ArrowRight, Copy, Check, History, Trophy, Clock } from 'lucide-react';
import { cn } from '../lib/utils';

interface GameRecordSummary {
  recordId: string;
  players: { nickname: string; team: 'red' | 'blue' }[];
  startTime: number;
  endTime: number;
  winner: 'red' | 'blue' | null;
  totalMoves: number;
}

export const Lobby: React.FC = () => {
  const navigate = useNavigate();
  const { connect } = useSocket();
  const socket = useGameStore((s) => s.socket);
  const roomId = useGameStore((s) => s.roomId);
  const playerId = useGameStore((s) => s.playerId);
  const nickname = useGameStore((s) => s.nickname);
  const setNickname = useGameStore((s) => s.setNickname);
  const roomList = useGameStore((s) => s.roomList);
  const players = useGameStore((s) => s.players);
  const showError = useGameStore((s) => s.showError);
  const setRoomId = useGameStore((s) => s.setRoomId);
  const setPlayerId = useGameStore((s) => s.setPlayerId);
  const resetGame = useGameStore((s) => s.resetGame);

  const [joinRoomId, setJoinRoomId] = useState('');
  const [copied, setCopied] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [gameRecords, setGameRecords] = useState<GameRecordSummary[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);

  useEffect(() => {
    connect();
  }, [connect]);

  useEffect(() => {
    if (roomId && playerId && players.length >= 1) {
      navigate(`/game/${roomId}`);
    }
  }, [roomId, playerId, players.length, navigate]);

  const handleCreateRoom = () => {
    if (!nickname.trim()) {
      showError('请输入昵称');
      return;
    }
    if (!socket) {
      showError('连接服务器失败');
      return;
    }
    
    resetGame();
    setRoomId(null);
    setPlayerId(null);
    socket.emit('create-room', { nickname: nickname.trim() });
  };

  const handleJoinRoom = () => {
    if (!nickname.trim()) {
      showError('请输入昵称');
      return;
    }
    if (!joinRoomId.trim()) {
      showError('请输入房间号');
      return;
    }
    if (!socket) {
      showError('连接服务器失败');
      return;
    }
    
    resetGame();
    setRoomId(null);
    setPlayerId(null);
    socket.emit('join-room', { roomId: joinRoomId.trim().toUpperCase(), nickname: nickname.trim() });
  };

  const handleCopyRoomId = () => {
    if (roomId) {
      navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const loadGameRecords = () => {
    setLoadingRecords(true);
    setShowHistory(true);
    fetch('/api/game-records/list')
      .then(res => res.json())
      .then(result => {
        if (result.success) {
          setGameRecords(result.data);
        }
      })
      .catch(() => showError('获取历史对局失败'))
      .finally(() => setLoadingRecords(false));
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          background: `
            radial-gradient(ellipse at 20% 20%, rgba(13, 51, 32, 0.8) 0%, transparent 50%),
            radial-gradient(ellipse at 80% 80%, rgba(30, 64, 175, 0.4) 0%, transparent 50%),
            radial-gradient(ellipse at 50% 50%, rgba(196, 30, 58, 0.3) 0%, transparent 70%),
            linear-gradient(180deg, #0a0a0a 0%, #1a1a2e 100%)
          `,
        }}
      />
      
      <div className="absolute inset-0 opacity-5" style={{
        backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(212, 175, 55, 0.1) 2px, rgba(212, 175, 55, 0.1) 4px)`,
      }} />

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-yellow-600 to-amber-800 mb-4 shadow-2xl">
            <Swords className="w-10 h-10 text-yellow-100" />
          </div>
          <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 mb-2">
            暗棋对战
          </h1>
          <p className="text-gray-400 text-sm">军棋翻翻棋 · 在线对战</p>
        </div>

        <div className="bg-gray-900/80 backdrop-blur-xl rounded-3xl p-8 border border-gray-800 shadow-2xl">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                玩家昵称
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="输入你的昵称"
                className="w-full px-4 py-3 bg-gray-800/50 border-2 border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500 transition-all duration-200"
                maxLength={12}
              />
            </div>

            <button
              onClick={handleCreateRoom}
              className="w-full py-4 px-6 bg-gradient-to-r from-yellow-600 to-amber-700 hover:from-yellow-500 hover:to-amber-600 text-white font-bold rounded-xl transition-all duration-200 transform hover:scale-105 active:scale-95 shadow-lg hover:shadow-yellow-500/25 flex items-center justify-center gap-3"
            >
              <Plus className="w-5 h-5" />
              创建房间
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700" />
              </div>
              <div className="relative flex justify-center">
                <span className="px-4 bg-gray-900 text-gray-500 text-sm">或</span>
              </div>
            </div>

            <div className="flex gap-3">
              <input
                type="text"
                value={joinRoomId}
                onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
                placeholder="输入房间号"
                className="flex-1 px-4 py-3 bg-gray-800/50 border-2 border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-all duration-200 uppercase tracking-widest font-mono"
                maxLength={4}
              />
              <button
                onClick={handleJoinRoom}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-500 hover:to-blue-700 text-white font-bold rounded-xl transition-all duration-200 transform hover:scale-105 active:scale-95 shadow-lg hover:shadow-blue-500/25 flex items-center gap-2"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {roomId && (
            <div className="mt-6 p-4 bg-gray-800/50 rounded-xl border border-yellow-500/30">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-gray-400 mb-1">你的房间号</div>
                  <div className="text-2xl font-mono font-bold text-yellow-400 tracking-widest">
                    {roomId}
                  </div>
                </div>
                <button
                  onClick={handleCopyRoomId}
                  className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  {copied ? (
                    <Check className="w-5 h-5 text-green-400" />
                  ) : (
                    <Copy className="w-5 h-5 text-gray-400" />
                  )}
                </button>
              </div>
              <div className="mt-2 text-xs text-gray-500">
                等待对手加入... ({players.length}/2)
              </div>
            </div>
          )}
        </div>

        {roomList.length > 0 && (
          <div className="mt-6 bg-gray-900/60 backdrop-blur-xl rounded-2xl p-6 border border-gray-800">
            <div className="flex items-center gap-2 mb-4">
              <Users className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-400">可用房间</span>
            </div>
            <div className="space-y-2">
              {roomList.map((room) => (
                <button
                  key={room.roomId}
                  onClick={() => setJoinRoomId(room.roomId)}
                  className={cn(
                    'w-full p-3 rounded-xl flex items-center justify-between transition-all duration-200',
                    'bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-yellow-500/50'
                  )}
                >
                  <span className="font-mono text-yellow-400 tracking-wider">{room.roomId}</span>
                  <span className="text-xs text-gray-400">{room.players}/2 玩家</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6">
          <button
            onClick={loadGameRecords}
            className="w-full py-3 px-4 bg-gray-900/60 hover:bg-gray-800/60 rounded-2xl border border-gray-800 transition-all duration-200 flex items-center justify-center gap-2 text-gray-400 hover:text-yellow-400"
          >
            <History className="w-4 h-4" />
            <span className="text-sm">历史对局回放</span>
          </button>
        </div>

        {showHistory && (
          <div className="mt-4 bg-gray-900/60 backdrop-blur-xl rounded-2xl p-6 border border-gray-800">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-yellow-400" />
                <span className="text-sm text-yellow-400 font-bold">历史对局</span>
              </div>
              <button
                onClick={() => setShowHistory(false)}
                className="text-xs text-gray-500 hover:text-gray-300"
              >
                收起
              </button>
            </div>

            {loadingRecords ? (
              <div className="text-center py-6 text-gray-500 text-sm">加载中...</div>
            ) : gameRecords.length === 0 ? (
              <div className="text-center py-6 text-gray-500 text-sm">暂无历史对局记录</div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {gameRecords.map((record) => {
                  const redP = record.players.find(p => p.team === 'red');
                  const blueP = record.players.find(p => p.team === 'blue');
                  const duration = Math.round((record.endTime - record.startTime) / 1000);
                  const mins = Math.floor(duration / 60);
                  const secs = duration % 60;
                  const dateStr = new Date(record.startTime).toLocaleDateString('zh-CN');

                  return (
                    <button
                      key={record.recordId}
                      onClick={() => navigate(`/replay/${record.recordId}`)}
                      className="w-full p-3 rounded-xl bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-yellow-500/50 transition-all duration-200 text-left"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-500">{dateStr}</span>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3 h-3 text-gray-500" />
                          <span className="text-xs text-gray-500">{mins}分{secs}秒</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-red-400">{redP?.nickname}</span>
                          <span className="text-gray-600">vs</span>
                          <span className="text-blue-400">{blueP?.nickname}</span>
                        </div>
                        {record.winner && (
                          <div className="flex items-center gap-1">
                            <Trophy className="w-3 h-3 text-yellow-400" />
                            <span className={record.winner === 'red' ? 'text-red-400 text-xs' : 'text-blue-400 text-xs'}>
                              {record.winner === 'red' ? '红胜' : '蓝胜'}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        {record.totalMoves} 步
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="mt-6 text-center">
          <div className="text-xs text-gray-600">
            <p>游戏规则：翻棋对战，吃对方军旗获胜</p>
            <p className="mt-1">地雷只能被工兵吃，炸弹与任何棋子同归于尽</p>
          </div>
        </div>
      </div>
    </div>
  );
};
