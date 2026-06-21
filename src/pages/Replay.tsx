import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Cell, Move, PIECE_CONFIG } from '../../shared/types';
import { ChessPiece } from '../components/ChessPiece';
import { replayUpTo, getMoveDescription } from '../lib/replayEngine';
import {
  Home, Play, Pause, SkipBack, SkipForward, ChevronLeft, ChevronRight,
  Download, Clock, Users, Trophy, Volume2, VolumeX
} from 'lucide-react';
import { cn } from '../lib/utils';

interface GameRecordDetail {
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

export const Replay: React.FC = () => {
  const { recordId } = useParams<{ recordId: string }>();
  const navigate = useNavigate();

  const [record, setRecord] = useState<GameRecordDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(1);
  const playTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!recordId) return;
    setLoading(true);
    fetch(`/api/game-records/${recordId}`)
      .then(res => {
        if (!res.ok) throw new Error('获取对局记录失败');
        return res.json();
      })
      .then(result => {
        if (result.success) {
          setRecord(result.data);
        } else {
          setError(result.error || '获取对局记录失败');
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [recordId]);

  const totalSteps = record?.moveHistory.length || 0;

  const replayResult = record
    ? replayUpTo(record.initialBoard, record.moveHistory, currentStep)
    : null;

  const currentBoard = replayResult?.board;
  const capturedPieces = replayResult?.capturedPieces;

  const currentMove = record?.moveHistory[currentStep - 1];
  const currentMoveDescription = currentMove
    ? getMoveDescription(
        currentMove,
        currentMove.playerId === record?.players[0]?.nickname
          ? record.players[0]?.nickname
          : record?.players[1]?.nickname
      )
    : null;

  useEffect(() => {
    if (isPlaying && currentStep < totalSteps) {
      playTimerRef.current = setInterval(() => {
        setCurrentStep(prev => {
          if (prev >= totalSteps) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 1500 / playSpeed);
    } else {
      setIsPlaying(false);
    }

    return () => {
      if (playTimerRef.current) {
        clearInterval(playTimerRef.current);
      }
    };
  }, [isPlaying, playSpeed, totalSteps]);

  const handlePlay = useCallback(() => {
    if (currentStep >= totalSteps) {
      setCurrentStep(0);
    }
    setIsPlaying(true);
  }, [currentStep, totalSteps]);

  const handlePause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const handleStepForward = useCallback(() => {
    setIsPlaying(false);
    if (currentStep < totalSteps) {
      setCurrentStep(prev => prev + 1);
    }
  }, [currentStep, totalSteps]);

  const handleStepBack = useCallback(() => {
    setIsPlaying(false);
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  }, [currentStep]);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setCurrentStep(0);
  }, []);

  const handleExport = useCallback(() => {
    if (!recordId) return;
    window.open(`/api/game-records/${recordId}/export`, '_blank');
  }, [recordId]);

  const handleSliderChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setIsPlaying(false);
    setCurrentStep(Number(e.target.value));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <div className="text-gray-400">加载对局记录...</div>
        </div>
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="text-red-400 text-lg mb-4">{error || '对局记录不存在'}</div>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-xl"
          >
            返回大厅
          </button>
        </div>
      </div>
    );
  }

  const redPlayer = record.players.find(p => p.team === 'red');
  const bluePlayer = record.players.find(p => p.team === 'blue');
  const duration = Math.round((record.endTime - record.startTime) / 1000);
  const minutes = Math.floor(duration / 60);
  const seconds = duration % 60;

  const lastMovePos = currentMove?.to || currentMove?.from;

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
            onClick={() => navigate('/')}
            className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 hover:bg-gray-700/50 rounded-lg text-gray-300 transition-colors"
          >
            <Home className="w-4 h-4" />
            返回大厅
          </button>

          <div className="flex items-center gap-2">
            <span className="text-gray-400 text-sm">回放模式</span>
            <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 text-xs font-bold rounded">
              {currentStep}/{totalSteps}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-4 h-4 text-gray-400" />
                <span className="text-sm font-bold text-gray-300">对局信息</span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-red-500 rounded-full" />
                    <span className="text-red-400 text-sm font-bold">{redPlayer?.nickname}</span>
                  </span>
                  {record.winner === 'red' && <Trophy className="w-4 h-4 text-yellow-400" />}
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-blue-500 rounded-full" />
                    <span className="text-blue-400 text-sm font-bold">{bluePlayer?.nickname}</span>
                  </span>
                  {record.winner === 'blue' && <Trophy className="w-4 h-4 text-yellow-400" />}
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-gray-700 space-y-1 text-xs text-gray-400">
                <div className="flex items-center gap-2">
                  <Clock className="w-3 h-3" />
                  <span>时长 {minutes}分{seconds}秒</span>
                </div>
                <div>
                  {record.winner && (
                    <span className="text-yellow-400">
                      {record.winner === 'red' ? '红方' : '蓝方'}胜 - {record.winReason}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-sm font-bold text-gray-300">被吃棋子</span>
              </div>
              <div className="space-y-2">
                <div>
                  <span className="text-xs text-red-400">红方损失:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {capturedPieces?.red.length === 0 ? (
                      <span className="text-xs text-gray-500">无</span>
                    ) : (
                      capturedPieces?.red.map((p, i) => (
                        <span key={i} className="text-xs bg-red-900/30 text-red-300 px-1 rounded">
                          {PIECE_CONFIG[p.type]?.symbol}
                        </span>
                      ))
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-blue-400">蓝方损失:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {capturedPieces?.blue.length === 0 ? (
                      <span className="text-xs text-gray-500">无</span>
                    ) : (
                      capturedPieces?.blue.map((p, i) => (
                        <span key={i} className="text-xs bg-blue-900/30 text-blue-300 px-1 rounded">
                          {PIECE_CONFIG[p.type]?.symbol}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="relative">
              <div
                className="grid grid-cols-5 gap-1.5 sm:gap-2 p-3 sm:p-4 rounded-xl"
                style={{
                  background: 'linear-gradient(145deg, #1a3d2a 0%, #0d2818 100%)',
                  boxShadow: '0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
                  border: '3px solid #8b7355',
                  width: 'min(90vw, 560px)',
                }}
              >
                {currentBoard?.map((row, rowIndex) =>
                  row.map((cell, colIndex) => {
                    const isLastMove =
                      lastMovePos?.row === rowIndex && lastMovePos?.col === colIndex;
                    return (
                      <div
                        key={`${rowIndex}-${colIndex}`}
                        className={cn(
                          'relative flex items-center justify-center aspect-square rounded-md transition-all duration-200'
                        )}
                        style={{
                          background: 'linear-gradient(145deg, #2d5a3d 0%, #1a4028 100%)',
                          boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.3)',
                          border: isLastMove
                            ? '2px solid #d4af37'
                            : '1px solid rgba(139, 115, 85, 0.4)',
                        }}
                      >
                        <ChessPiece piece={cell.piece} isLastMove={isLastMove} disabled />
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="mt-4 w-full max-w-[560px]">
              {currentMove && (
                <div className="text-center text-sm text-gray-400 mb-3 min-h-[20px]">
                  {getMoveDescription(
                    currentMove,
                    currentMove.playerId === record.players[0]?.nickname
                      ? record.players[0]?.nickname
                      : record.players[1]?.nickname
                  )}
                </div>
              )}

              <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                <div className="flex items-center gap-2 mb-3">
                  <input
                    type="range"
                    min={0}
                    max={totalSteps}
                    value={currentStep}
                    onChange={handleSliderChange}
                    className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-yellow-500"
                  />
                  <span className="text-xs text-gray-400 min-w-[60px] text-right">
                    {currentStep}/{totalSteps}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-2">
                  <button
                    onClick={handleReset}
                    className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white transition-colors"
                    title="回到开始"
                  >
                    <SkipBack className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleStepBack}
                    className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white transition-colors"
                    title="上一步"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  {isPlaying ? (
                    <button
                      onClick={handlePause}
                      className="p-3 bg-yellow-600 hover:bg-yellow-500 rounded-xl text-white transition-colors"
                      title="暂停"
                    >
                      <Pause className="w-6 h-6" />
                    </button>
                  ) : (
                    <button
                      onClick={handlePlay}
                      className="p-3 bg-yellow-600 hover:bg-yellow-500 rounded-xl text-white transition-colors"
                      title="播放"
                    >
                      <Play className="w-6 h-6" />
                    </button>
                  )}
                  <button
                    onClick={handleStepForward}
                    className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white transition-colors"
                    title="下一步"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setCurrentStep(totalSteps)}
                    className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white transition-colors"
                    title="跳到结尾"
                  >
                    <SkipForward className="w-5 h-5" />
                  </button>

                  <div className="w-px h-8 bg-gray-700 mx-1" />

                  <select
                    value={playSpeed}
                    onChange={(e) => setPlaySpeed(Number(e.target.value))}
                    className="px-2 py-1 bg-gray-700 border border-gray-600 rounded text-gray-300 text-xs"
                  >
                    <option value={0.5}>0.5x</option>
                    <option value={1}>1x</option>
                    <option value={2}>2x</option>
                    <option value={4}>4x</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-gray-300">棋谱记录</h3>
                <button
                  onClick={handleExport}
                  className="flex items-center gap-1 px-3 py-1.5 bg-yellow-600/20 hover:bg-yellow-600/30 text-yellow-400 text-xs rounded-lg transition-colors"
                >
                  <Download className="w-3 h-3" />
                  导出棋谱
                </button>
              </div>

              <div className="space-y-1 max-h-96 overflow-y-auto">
                {record.moveHistory.length === 0 ? (
                  <div className="text-xs text-gray-500 text-center py-4">暂无记录</div>
                ) : (
                  record.moveHistory.map((move, index) => {
                    const isActive = index === currentStep - 1;
                    const isPast = index < currentStep;
                    const movePlayerTeam =
                      index % 2 === 0 ? 'red' : 'blue';
                    const movePlayer =
                      movePlayerTeam === 'red' ? redPlayer : bluePlayer;

                    return (
                      <div
                        key={index}
                        onClick={() => {
                          setIsPlaying(false);
                          setCurrentStep(index + 1);
                        }}
                        className={cn(
                          'text-xs py-2 px-2 rounded cursor-pointer transition-all',
                          isActive
                            ? 'bg-yellow-600/20 border border-yellow-500/50'
                            : isPast
                              ? 'bg-gray-900/50 border border-transparent'
                              : 'bg-gray-900/20 border border-transparent opacity-50',
                          'hover:bg-gray-700/50'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={
                              movePlayerTeam === 'red'
                                ? 'text-red-400'
                                : 'text-blue-400'
                            }
                          >
                            {String(index + 1).padStart(2, '0')}.{' '}
                            {movePlayer?.nickname}
                          </span>
                          <span className="text-gray-500">
                            {move.type === 'reveal'
                              ? '翻棋'
                              : move.type === 'move'
                                ? '移动'
                                : '吃子'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
