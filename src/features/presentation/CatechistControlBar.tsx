import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  LogOut,
  ChevronDown,
  ChevronUp,
  Keyboard,
  Music,
} from 'lucide-react';
import { GamePhase, GameSettings } from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { audioManager } from '@/services/audioManager';

interface CatechistControlBarProps {
  currentIndex: number;
  totalQuestions: number;
  phase: GamePhase;
  isTimerRunning: boolean;
  hasTimer: boolean;
  isFullscreen: boolean;
  settings: GameSettings;
  onPrev: () => void;
  onNext: () => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onRevealAnswer: () => void;
  onHideAnswer: () => void;
  onToggleFullscreen: () => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onExitGame: () => void;
}

export const CatechistControlBar: React.FC<CatechistControlBarProps> = ({
  currentIndex,
  totalQuestions,
  phase,
  isTimerRunning,
  hasTimer,
  isFullscreen,
  settings,
  onPrev,
  onNext,
  onToggleTimer,
  onResetTimer,
  onRevealAnswer,
  onHideAnswer,
  onToggleFullscreen,
  onUpdateSettings,
  onExitGame,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showAudioMenu, setShowAudioMenu] = useState(false);

  const isRevealed = phase === 'answer_revealed';

  if (collapsed) {
    return (
      <div className="fixed bottom-2 right-3 z-40">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="flex items-center gap-1.5 rounded-full border-2 border-sky-300 bg-white/95 backdrop-blur px-3.5 py-1.5 text-xs font-extrabold text-sky-900 shadow-md hover:bg-sky-50"
          title="Mở thanh điều khiển Giáo lý viên"
        >
          <ChevronUp className="w-3.5 h-3.5 text-sky-600" />
          <span>Điều khiển</span>
        </button>
      </div>
    );
  }

  return (
    <footer className="relative z-30 h-13 shrink-0 w-full border-t-2 border-[#BDE7FF] bg-white/95 backdrop-blur-md px-3 sm:px-6 py-1.5">
      {/* Popover: Keyboard Shortcuts Help */}
      {showShortcuts && (
        <div className="absolute bottom-full right-4 mb-2 w-80 rounded-3xl border-3 border-sky-200 bg-white p-4 shadow-2xl z-50">
          <div className="flex items-center justify-between mb-2">
            <h4 className="flex items-center gap-1.5 text-sm font-black text-slate-800">
              <Keyboard className="w-4 h-4 text-sky-600" />
              Bảng phím tắt Giáo lý viên
            </h4>
            <button
              type="button"
              onClick={() => setShowShortcuts(false)}
              className="text-xs font-bold text-slate-400 hover:text-slate-700"
            >
              Đóng
            </button>
          </div>
          <div className="space-y-1 text-xs">
            {[
              ['Space', 'Bắt đầu / Tạm dừng giờ'],
              ['Enter', 'Hiện đáp án đúng'],
              ['→ (ArrowRight)', 'Câu tiếp theo'],
              ['← (ArrowLeft)', 'Câu trước'],
              ['R', 'Đặt lại thời gian'],
              ['F', 'Toàn màn hình'],
              ['Esc', 'Thoát toàn màn hình'],
            ].map(([key, desc]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-2.5 py-1"
              >
                <span className="font-semibold text-slate-600">{desc}</span>
                <kbd className="rounded bg-white border border-slate-200 px-2 py-0.5 font-black text-slate-800">
                  {key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Popover: Audio Quick Settings */}
      {showAudioMenu && (
        <div className="absolute bottom-full right-16 mb-2 w-72 rounded-3xl border-3 border-purple-200 bg-white p-4 shadow-2xl z-50 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-1.5 text-sm font-black text-slate-800">
              <Volume2 className="w-4 h-4 text-purple-600" />
              Cài đặt âm thanh
            </h4>
            <button
              type="button"
              onClick={() => setShowAudioMenu(false)}
              className="text-xs font-bold text-slate-400 hover:text-slate-700"
            >
              Đóng
            </button>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
              <span>Âm lượng chung</span>
              <span>{Math.round(settings.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                audioManager.setVolume(v);
                onUpdateSettings({ volume: v });
              }}
              className="w-full accent-purple-600"
            />
          </div>

          <div className="space-y-2 text-xs font-bold text-slate-700">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Âm thanh công bố đáp án</span>
              <input
                type="checkbox"
                checked={settings.revealSoundEnabled}
                onChange={(e) =>
                  onUpdateSettings({ revealSoundEnabled: e.target.checked })
                }
                className="rounded accent-purple-600 w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Âm thanh đếm ngược</span>
              <input
                type="checkbox"
                checked={settings.countdownSoundEnabled}
                onChange={(e) =>
                  onUpdateSettings({ countdownSoundEnabled: e.target.checked })
                }
                className="rounded accent-purple-600 w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="flex items-center gap-1">
                <Music className="w-3.5 h-3.5 text-purple-500" />
                Nhạc nền dịu nhẹ
              </span>
              <input
                type="checkbox"
                checked={settings.bgmEnabled}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  onUpdateSettings({ bgmEnabled: enabled });
                  if (enabled) audioManager.startBgm();
                  else audioManager.stopBgm();
                }}
                className="rounded accent-purple-600 w-4 h-4"
              />
            </label>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-6xl flex items-center justify-between gap-2">
        {/* Left: Navigation & Timer Controls */}
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentIndex <= 0}
            onClick={onPrev}
            title="Câu trước (Phím mũi tên trái ←)"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Câu trước</span>
          </Button>

          {hasTimer && (
            <>
              <Button
                type="button"
                variant={isTimerRunning ? 'pastelYellow' : 'pastelBlue'}
                size="sm"
                disabled={isRevealed}
                onClick={onToggleTimer}
                title="Bắt đầu / Tạm dừng đồng hồ (Phím Space)"
              >
                {isTimerRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Tạm dừng</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Bắt đầu giờ</span>
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onResetTimer}
                title="Đặt lại đồng hồ (Phím R)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Đặt lại giờ</span>
              </Button>
            </>
          )}
        </div>

        {/* Center: Quick Reveal / Hide & Next */}
        <div className="flex items-center gap-2">
          {!isRevealed ? (
            <Button
              type="button"
              variant="emerald"
              size="sm"
              onClick={onRevealAnswer}
              className="px-4 font-black"
              title="Công bố đáp án đúng (Phím Enter)"
            >
              <Eye className="w-3.5 h-3.5" />
              Hiện đáp án (Enter)
            </Button>
          ) : (
            <Button
              type="button"
              variant="pastelYellow"
              size="sm"
              onClick={onHideAnswer}
              title="Ẩn đáp án đúng"
            >
              <EyeOff className="w-3.5 h-3.5" />
              Ẩn đáp án
            </Button>
          )}

          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onNext}
            className="px-4 font-black"
            title="Chuyển sang câu tiếp theo (Phím mũi tên phải →)"
          >
            <span>
              {currentIndex + 1 >= totalQuestions ? 'Hoàn thành' : 'Câu tiếp (→)'}
            </span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Right: Utilities */}
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setShowAudioMenu((v) => !v);
              setShowShortcuts(false);
            }}
            title="Cài đặt âm thanh"
            aria-label="Cài đặt âm thanh"
          >
            {settings.volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-500" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-purple-600" />
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setShowShortcuts((v) => !v);
              setShowAudioMenu(false);
            }}
            title="Xem phím tắt điều khiển"
            aria-label="Phím tắt"
          >
            <Keyboard className="w-3.5 h-3.5 text-sky-600" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleFullscreen}
            title="Toàn màn hình (Phím F)"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(true)}
            title="Thu gọn thanh điều khiển"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </Button>

          <Button
            type="button"
            variant="pastelPink"
            size="sm"
            onClick={onExitGame}
            title="Thoát trò chơi về trang chủ"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-700" />
            <span className="hidden sm:inline text-rose-800">Thoát</span>
          </Button>
        </div>
      </div>
    </footer>
  );
};
