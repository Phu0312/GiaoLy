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
    <footer className="relative z-30 h-16 shrink-0 w-full border-t border-[#E5D5BE] bg-[#FFFCF7]/95 backdrop-blur-md px-3 sm:px-6 flex items-center">
      {showShortcuts && (
        <div className="absolute bottom-full right-4 mb-2 w-72 rounded-2xl border border-[#DECBB2] bg-[#FFFCF7] p-4 shadow-storybook-lg z-50">
          <div className="flex items-center justify-between mb-2">
            <h4 className="flex items-center gap-1.5 text-xs font-bold text-[#3D2C1E]">
              <Keyboard className="w-4 h-4 text-[#9A7438]" />
              Phím tắt trình chiếu
            </h4>
            <button
              type="button"
              onClick={() => setShowShortcuts(false)}
              className="text-xs font-medium text-[#7A6352] hover:text-[#3D2C1E]"
            >
              Đóng
            </button>
          </div>
          <div className="space-y-1 text-xs">
            {[
              ['Space', 'Bắt đầu / Tạm dừng giờ'],
              ['Enter', 'Hiện đáp án'],
              ['→', 'Câu tiếp theo'],
              ['←', 'Câu trước'],
              ['R', 'Đặt lại thời gian'],
              ['F / Esc', 'Toàn màn hình'],
            ].map(([key, desc]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-lg bg-[#FFF9EE] px-2.5 py-1.5"
              >
                <span className="text-[#5B4636]">{desc}</span>
                <kbd className="rounded bg-[#FFFCF7] border border-[#DECBB2] px-1.5 py-0.5 font-bold text-[#3D2C1E]">
                  {key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-6xl flex items-center justify-between gap-2 sm:gap-3">
        {/* LEFT: Secondary Controls (Prev, Pause, Reset Timer) */}
        <div className="flex items-center gap-1.5 sm:gap-2">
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
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isRevealed}
                    onClick={onToggleTimer}
                    title="Tạm dừng / Tiếp tục giờ (Space)"
                  >
                    {isTimerRunning ? (
                      <>
                        <Pause className="w-3.5 h-3.5 text-[#9A631A]" />
                        <span className="hidden md:inline">Tạm dừng</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 text-[#3B6E45] fill-current" />
                        <span className="hidden md:inline">Tiếp tục giờ</span>
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isRevealed}
                    onClick={onResetTimer}
                    title="Đặt lại thời gian (R)"
                    className="hidden lg:inline-flex"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#7A6352]" />
                    <span>Đặt lại giờ</span>
                  </Button>
                </>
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
              <LogOut className="w-3.5 h-3.5 text-[#7A6352]" />
              <span>Thoát</span>
            </Button>
          )}
        </div>

        {/* CENTER: ONE Primary Action ("Hiện đáp án" -> "Câu tiếp theo") */}
        <div className="flex items-center justify-center">
          {isClassic &&
            (!isRevealed ? (
              <Button
                type="button"
                variant="emerald"
                size="lg"
                data-testid="btn-reveal-answer-main"
                onClick={onRevealAnswer}
                className="px-6 sm:px-8 font-bold shadow-sm"
                title="Hiện đáp án (Enter)"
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
                title="Câu tiếp theo (→)"
              >
                <span>
                  {currentIndex + 1 >= totalQuestions
                    ? 'Hoàn thành bài học'
                    : 'Câu tiếp theo'}
                </span>
                <ChevronRight className="w-4 h-4 text-[#F5DE9B]" />
              </Button>
            ))}
        </div>

        {/* RIGHT: Fullscreen, Settings Menu & Exit */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {settings.surpriseGift?.enabled !== false && onOpenGiftBox && (
            <Button
              type="button"
              variant="pastelPink"
              size="sm"
              data-testid="open-surprise-gift-btn"
              onClick={onOpenGiftBox}
              title="Mở Hộp Quà Yêu Thương"
            >
              <Gift className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Hộp quà</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Thoát toàn màn hình (Esc)' : 'Toàn màn hình (F)'}
            className="hidden md:inline-flex"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden lg:inline">Toàn màn hình</span>
          </Button>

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
                title="Tùy chỉnh âm thanh & công cụ"
              >
                <MoreHorizontal className="w-4 h-4" />
                <span className="hidden sm:inline">Tùy chỉnh</span>
              </Button>
            }
          >
            {(close) => (
              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  {isClassic && isRevealed && (
                    <button
                      type="button"
                      onClick={() => {
                        onHideAnswer();
                        close();
                      }}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-[#4A382B] hover:bg-[#F5E9D5] text-left"
                    >
                      <EyeOff className="w-3.5 h-3.5 text-[#7A6352]" />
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
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-[#4A382B] hover:bg-[#F5E9D5] text-left"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#7A6352]" />
                      Đặt lại thời gian (R)
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onToggleFullscreen();
                      close();
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-[#4A382B] hover:bg-[#F5E9D5] text-left"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-3.5 h-3.5 text-[#7A6352]" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5 text-[#7A6352]" />
                    )}
                    {isFullscreen
                      ? 'Thoát toàn màn hình (Esc)'
                      : 'Toàn màn hình (F)'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowShortcuts((v) => !v);
                      close();
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-[#4A382B] hover:bg-[#F5E9D5] text-left"
                  >
                    <Keyboard className="w-3.5 h-3.5 text-[#7A6352]" />
                    Xem phím tắt điều khiển
                  </button>
                </div>

                {/* Audio & Effects */}
                <div className="pt-2.5 border-t border-[#EFE3D2] space-y-2">
                  <div className="flex items-center justify-between text-[#3D2C1E] font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      {settings.volume === 0 ? (
                        <VolumeX className="w-3.5 h-3.5 text-[#A63434]" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-[#9A7438]" />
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
                    className="w-full accent-[#5B4636]"
                  />

                  <label className="flex items-center justify-between cursor-pointer font-medium text-[#4A382B]">
                    <span className="inline-flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5 text-[#7A6352]" />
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
                      className="rounded accent-[#5B4636] w-4 h-4"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer font-medium text-[#4A382B]">
                    <span className="inline-flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-[#C26A7A]" />
                      Thiên Thần Nhỏ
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
                      className="rounded accent-[#5B4636] w-4 h-4"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer font-medium text-[#4A382B]">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#9A7438]" />
                      Giảm chuyển động
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.reduceMotion}
                      onChange={(e) =>
                        onUpdateSettings({ reduceMotion: e.target.checked })
                      }
                      className="rounded accent-[#5B4636] w-4 h-4"
                    />
                  </label>
                </div>

                {/* Quick Liturgical Season Switch */}
                <div className="pt-2.5 border-t border-[#EFE3D2]">
                  <label className="block font-semibold text-[#3D2C1E] mb-1">
                    Mùa Phụng Vụ
                  </label>
                  <select
                    value={settings.liturgicalSeason}
                    onChange={(e) =>
                      onUpdateSettings({
                        liturgicalSeason: e.target.value as LiturgicalSeasonId,
                      })
                    }
                    className="w-full h-8 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] px-2 text-xs font-medium text-[#3D2C1E]"
                  >
                    {Object.values(LITURGICAL_SEASONS).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </PopoverMenu>

          {isClassic && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onExitGame}
              title="Thoát trò chơi"
            >
              <LogOut className="w-3.5 h-3.5 text-[#A63434]" />
              <span className="hidden sm:inline">Thoát</span>
            </Button>
          )}
        </div>
      </div>
    </footer>
  );
};
