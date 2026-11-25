import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  ArrowLeft,
  Footprints,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useGameStore } from '@/stores/gameStore';
import { OptionKey } from '@/types/quiz';
import { audioManager } from '@/services/audioManager';
import { LITURGICAL_SEASONS } from '@/utils/themes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

const OPTION_BADGE_COLORS: Record<OptionKey, string> = {
  A: 'bg-blue-600 text-white',
  B: 'bg-rose-600 text-white',
  C: 'bg-amber-500 text-white',
  D: 'bg-violet-600 text-white',
};

interface SharedQuestionModalProps {
  contextBadge: string;
}

export const SharedQuestionModal: React.FC<SharedQuestionModalProps> = ({
  contextBadge,
}) => {
  const {
    playableQuestions,
    currentIndex,
    phase,
    selectedOption,
    isTimeout,
    remainingTime,
    isTimerRunning,
    settings,
    modeProgress,
    selectOption,
    revealAnswer,
    hideAnswer,
    toggleTimer,
    resetTimer,
    returnToTileBoard,
    returnToWheel,
    resolveSinaiQuestion,
  } = useGameStore();

  if (!modeProgress.activeQuestionModalOpen) return null;
  const currentQ = playableQuestions[currentIndex];
  if (!currentQ) return null;

  const isRevealed = phase === 'answer_revealed';
  const hasTimer = settings.timePerQuestion > 0;
  const liturgicalInfo =
    LITURGICAL_SEASONS[settings.liturgicalSeason] || LITURGICAL_SEASONS.default;

  const handleSelectOption = (key: OptionKey) => {
    if (isRevealed) return;
    audioManager.playEffect('click');
    selectOption(key);
  };

  const handleRevealAnswer = () => {
    if (isRevealed) {
      hideAnswer();
      return;
    }
    if (settings.revealSoundEnabled) {
      audioManager.playEffect('reveal');
    }
    if (
      settings.confettiEnabled &&
      !settings.reduceMotion &&
      !liturgicalInfo.gentleEffects
    ) {
      try {
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.65 },
        });
      } catch {
        // Ignore in test environment
      }
    }
    revealAnswer();
  };

  return (
    <div
      data-testid="shared-question-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-5"
    >
      <div className="relative flex flex-col w-full max-w-4xl max-h-[92dvh] rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        {/* Clean Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-5 py-3 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2">
            <Badge variant="primary">{contextBadge}</Badge>
            <Badge variant="neutral">+{currentQ.points || 10} điểm</Badge>
          </div>

          {hasTimer && (
            <div className="flex items-center gap-1.5">
              <div
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold border tabular-nums ${
                  isTimeout
                    ? 'bg-rose-50 border-rose-300 text-rose-700'
                    : remainingTime <= 5
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span data-testid="modal-timer-value">{remainingTime}s</span>
              </div>

              <button
                type="button"
                onClick={toggleTimer}
                className="rounded-lg bg-white hover:bg-slate-100 p-1.5 text-slate-600 border border-slate-200"
                title={isTimerRunning ? 'Tạm dừng' : 'Tiếp tục'}
              >
                {isTimerRunning ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={resetTimer}
                className="rounded-lg bg-white hover:bg-slate-100 p-1.5 text-slate-600 border border-slate-200"
                title="Đặt lại đồng hồ"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Timeout Notice (Never auto-reveals answer!) */}
        {isTimeout && !isRevealed && (
          <div
            data-testid="modal-timeout-banner"
            className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-center text-xs sm:text-sm font-semibold text-amber-900 shrink-0"
          >
            Hết giờ rồi! Mời Giáo lý viên gọi các em trả lời và nhấn &ldquo;Hiện đáp án&rdquo;.
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/40 p-5 text-center">
            <h3
              data-testid="modal-question-content"
              className="game-question leading-snug"
              style={{ fontSize: 'clamp(1.2rem, 2.2vw, 1.75rem)' }}
            >
              {currentQ.content}
            </h3>

            {currentQ.imageUrl && (
              <div className="mt-4 flex justify-center">
                <img
                  src={currentQ.imageUrl}
                  alt="Minh họa câu hỏi"
                  className="max-h-40 sm:max-h-48 rounded-xl object-contain border border-slate-200 bg-white p-1"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {OPTION_KEYS.map((key) => {
              const isSelected = selectedOption === key;
              const isCorrect = currentQ.correctDisplayKey === key;

              let cardClasses =
                'bg-white border-slate-200 hover:border-blue-400 hover:bg-slate-50 text-slate-900';
              if (isRevealed) {
                if (isCorrect) {
                  cardClasses =
                    'bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-200';
                } else if (isSelected) {
                  cardClasses = 'bg-rose-50/60 border-rose-200 text-rose-800 opacity-75';
                } else {
                  cardClasses = 'bg-slate-50 border-slate-200 text-slate-400 opacity-50';
                }
              } else if (isSelected) {
                cardClasses =
                  'bg-blue-50/70 border-blue-600 text-blue-950 ring-2 ring-blue-200';
              }

              return (
                <button
                  key={key}
                  type="button"
                  data-testid={`modal-option-${key}`}
                  onClick={() => handleSelectOption(key)}
                  className={`relative flex items-center gap-3.5 rounded-xl border-2 p-4 text-left transition-colors ${cardClasses}`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-base font-bold ${
                      isRevealed && isCorrect
                        ? 'bg-emerald-600 text-white'
                        : OPTION_BADGE_COLORS[key]
                    }`}
                  >
                    {key}
                  </span>

                  <span
                    className="flex-1 game-answer"
                    style={{ fontSize: 'clamp(1rem, 1.5vw, 1.25rem)' }}
                  >
                    {currentQ.options[key]}
                  </span>

                  {isSelected && !isRevealed && (
                    <Badge variant="primary">Đang chọn</Badge>
                  )}

                  {isRevealed && isCorrect && (
                    <Badge
                      variant="success"
                      data-testid={`modal-correct-badge-${key}`}
                      className="bg-emerald-600 text-white border-emerald-600"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      ĐÚNG
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>

          {isRevealed && (currentQ.explanation || currentQ.bibleVerse) && (
            <div
              data-testid="modal-explanation-box"
              className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-1.5"
            >
              {currentQ.explanation && (
                <p className="text-sm font-medium text-emerald-950 flex items-start gap-2">
                  <HelpCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-bold">Giải thích:</strong>{' '}
                    {currentQ.explanation}
                  </span>
                </p>
              )}
              {currentQ.bibleVerse && (
                <p className="text-xs sm:text-sm font-medium text-emerald-900 flex items-start gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-bold">Trích dẫn:</strong>{' '}
                    {currentQ.bibleVerse}
                  </span>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Clean Contextual Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-5 py-3.5 border-t border-slate-200 shrink-0">
          <Button
            type="button"
            variant={isRevealed ? 'outline' : 'emerald'}
            size="lg"
            data-testid="modal-reveal-answer-btn"
            onClick={handleRevealAnswer}
            className="font-bold"
          >
            {isRevealed ? (
              <>
                <EyeOff className="w-4 h-4" />
                Ẩn đáp án
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                Hiện đáp án
              </>
            )}
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            {settings.gameMode === 'mystery-tiles' && (
              <Button
                type="button"
                variant={isRevealed ? 'default' : 'outline'}
                size="lg"
                data-testid="return-to-tiles-btn"
                onClick={() => {
                  audioManager.playEffect('tile');
                  returnToTileBoard();
                }}
              >
                <ArrowLeft className="w-4 h-4" />
                {isRevealed ? 'Hoàn thành ô & Quay lại' : 'Đóng ô'}
              </Button>
            )}

            {settings.gameMode === 'lucky-wheel' && (
              <Button
                type="button"
                variant={isRevealed ? 'default' : 'outline'}
                size="lg"
                data-testid="return-to-wheel-btn"
                onClick={returnToWheel}
              >
                <ArrowLeft className="w-4 h-4" />
                {isRevealed ? 'Tiếp tục quay' : 'Quay lại vòng quay'}
              </Button>
            )}

            {settings.gameMode === 'mount-sinai' && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid="sinai-retry-station-btn"
                  onClick={() => resolveSinaiQuestion('retry')}
                >
                  Thử lại trạm này
                </Button>

                <Button
                  type="button"
                  variant="pastelBlue"
                  size="sm"
                  data-testid="sinai-learn-advance-btn"
                  onClick={() => {
                    if (settings.mountSinai.soundEnabled) {
                      audioManager.playEffect('step');
                    }
                    resolveSinaiQuestion('learn_and_advance');
                  }}
                >
                  Cùng học & Tiến lên
                </Button>

                <Button
                  type="button"
                  variant="emerald"
                  size="default"
                  data-testid="sinai-confirm-correct-btn"
                  onClick={() => {
                    if (settings.mountSinai.soundEnabled) {
                      audioManager.playEffect('step');
                    }
                    resolveSinaiQuestion('correct');
                  }}
                >
                  <Footprints className="w-4 h-4" />
                  Đúng – Tiến lên trạm tiếp
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
