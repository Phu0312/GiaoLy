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
  Keyboard,
  Music,
  Gift,
  MoreHorizontal,
  Heart,
  Sparkles,
} from 'lucide-react';
import { GamePhase, GameSettings, LiturgicalSeasonId } from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { PopoverMenu } from '@/components/ui/popover-menu';
import { audioManager } from '@/services/audioManager';
import { LITURGICAL_SEASONS } from '@/utils/themes';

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
  onOpenGiftBox?: () => void;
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
  onOpenGiftBox,
}) => {
  const [showShortcuts, setShowShortcuts] = useState(false);

  const isRevealed = phase === 'answer_revealed';
  const isClassic = settings.gameMode === 'classic-quiz';

  return (
    <footer className="relative z-30 h-16 shrink-0 w-full border-t border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-6 flex items-center">
      {/* Keyboard Shortcuts Overlay Popover */}
      {showShortcuts && (
        <div className="absolute bottom-full right-4 mb-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl z-50">
          <div className="flex items-center justify-between mb-2">
            <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Keyboard className="w-4 h-4 text-blue-600" />
              Phím tắt trình chiếu
            </h4>
            <button
              type="button"
              onClick={() => setShowShortcuts(false)}
              className="text-xs font-medium text-slate-400 hover:text-slate-700"
            >
              Đóng
            </button>
          </div>
          <div className="space-y-1 text-xs">
            {[
              ['Space', 'Bắt đầu / Tạm dừng giờ'],
              ['Enter', 'Hiện đáp án đúng'],
              ['→', 'Tiếp tục / Câu tiếp'],
              ['←', 'Câu trước'],
              ['R', 'Đặt lại thời gian'],
              ['F / Esc', 'Toàn màn hình'],
            ].map(([key, desc]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5"
              >
                <span className="text-slate-600">{desc}</span>
                <kbd className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-bold text-slate-800">
                  {key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-6xl flex items-center justify-between gap-3">
        {/* LEFT: Contextual Back / Timer / Quick Exit */}
        <div className="flex items-center gap-2">
          {isClassic ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentIndex <= 0}
                onClick={onPrev}
                title="Câu trước (←)"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Câu trước</span>
              </Button>

              {hasTimer && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isRevealed}
                  onClick={onToggleTimer}
                  title="Bắt đầu / Tạm dừng giờ (Space)"
                >
                  {isTimerRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5 text-amber-600" />
                      <span className="hidden md:inline">Tạm dừng</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 text-blue-600 fill-current" />
                      <span className="hidden md:inline">Bắt đầu giờ</span>
                    </>
                  )}
                </Button>
              )}
            </>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onExitGame}
              title="Thoát trò chơi"
            >
              <LogOut className="w-3.5 h-3.5 text-slate-500" />
              <span>Thoát</span>
            </Button>
          )}
        </div>

        {/* CENTER: ONE Unmistakable Primary Action Button for Classic Quiz */}
        <div className="flex items-center justify-center">
          {isClassic && (
            !isRevealed ? (
              <Button
                type="button"
                variant="emerald"
                size="lg"
                data-testid="btn-reveal-answer-main"
                onClick={onRevealAnswer}
                className="px-6 sm:px-8 font-bold shadow-sm"
                title="Công bố đáp án đúng (Enter)"
              >
                <Eye className="w-4 h-4" />
                <span>Hiện đáp án</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="default"
                size="lg"
                data-testid="btn-next-question-main"
                onClick={onNext}
                className="px-6 sm:px-8 font-bold shadow-sm"
                title="Tiếp tục (→)"
              >
                <span>
                  {currentIndex + 1 >= totalQuestions
                    ? 'Hoàn thành bài học'
                    : 'Tiếp tục'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            )
          )}
        </div>

        {/* RIGHT: Gift Box Trigger + Single Organized Tools Menu */}
        <div className="flex items-center gap-2">
          {settings.surpriseGift?.enabled !== false && onOpenGiftBox && (
            <Button
              type="button"
              variant="pastelPink"
              size="sm"
              data-testid="open-surprise-gift-btn"
              onClick={onOpenGiftBox}
              title="Mở Hộp Quà Yêu Thương 3D"
            >
              <Gift className="w-3.5 h-3.5 text-rose-600" />
              <span className="hidden sm:inline">Hộp quà</span>
            </Button>
          )}

          <PopoverMenu
            align="right"
            position="top"
            menuClassName="w-72 p-3 space-y-3"
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="catechist-tools-menu-btn"
                title="Công cụ & Cài đặt nhanh"
              >
                <MoreHorizontal className="w-4 h-4" />
                <span className="hidden sm:inline">Công cụ</span>
              </Button>
            }
          >
            {(close) => (
              <div className="space-y-3 text-xs">
                {/* Quick Actions */}
                <div className="space-y-1">
                  {isClassic && isRevealed && (
                    <button
                      type="button"
                      onClick={() => {
                        onHideAnswer();
                        close();
                      }}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-100 text-left"
                    >
                      <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                      Ẩn lại đáp án vừa công bố
                    </button>
                  )}

                  {isClassic && hasTimer && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetTimer();
                        close();
                      }}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-100 text-left"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                      Đặt lại đồng hồ (R)
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onToggleFullscreen();
                      close();
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-100 text-left"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-3.5 h-3.5 text-slate-500" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
                    )}
                    {isFullscreen ? 'Thoát toàn màn hình (Esc)' : 'Toàn màn hình (F)'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowShortcuts((v) => !v);
                      close();
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-100 text-left"
                  >
                    <Keyboard className="w-3.5 h-3.5 text-slate-500" />
                    Xem phím tắt điều khiển
                  </button>
                </div>

                {/* Audio & Effects */}
                <div className="pt-2.5 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-slate-700 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      {settings.volume === 0 ? (
                        <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-blue-600" />
                      )}
                      Âm lượng
                    </span>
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
                    className="w-full accent-blue-600"
                  />

                  <label className="flex items-center justify-between cursor-pointer font-medium text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5 text-slate-500" />
                      Nhạc nền nhẹ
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
                      className="rounded accent-blue-600 w-4 h-4"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer font-medium text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-rose-500" />
                      Thiên Thần Nhỏ 3D
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.angelMascot.enabled}
                      onChange={(e) =>
                        onUpdateSettings({
                          angelMascot: {
                            ...settings.angelMascot,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="rounded accent-blue-600 w-4 h-4"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer font-medium text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      Giảm hiệu ứng 3D
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.reduceMotion}
                      onChange={(e) =>
                        onUpdateSettings({ reduceMotion: e.target.checked })
                      }
                      className="rounded accent-blue-600 w-4 h-4"
                    />
                  </label>
                </div>

                {/* Quick Liturgical Season Switch */}
                <div className="pt-2.5 border-t border-slate-100">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Mùa Phụng Vụ
                  </label>
                  <select
                    value={settings.liturgicalSeason}
                    onChange={(e) =>
                      onUpdateSettings({
                        liturgicalSeason: e.target.value as LiturgicalSeasonId,
                      })
                    }
                    className="w-full h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-800"
                  >
                    {Object.values(LITURGICAL_SEASONS).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Exit Action */}
                <div className="pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      onExitGame();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 px-3 py-2 font-semibold text-rose-700 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Thoát trò chơi
                  </button>
                </div>
              </div>
            )}
          </PopoverMenu>
        </div>
      </div>
    </footer>
  );
};
