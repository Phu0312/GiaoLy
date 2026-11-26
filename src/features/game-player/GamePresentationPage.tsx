import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Clock,
  CheckCircle2,
  BookOpen,
  Hand,
  Maximize2,
  AlertCircle,
  Plus,
  Minus,
  XCircle,
} from 'lucide-react';
import { OptionKey } from '@/types/quiz';
import { useGameStore } from '@/stores/gameStore';
import { useGameTimer } from '@/hooks/useGameTimer';
import { useFullscreen } from '@/hooks/useFullscreen';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { audioManager } from '@/services/audioManager';
import { LITURGICAL_SEASONS } from '@/utils/themes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LittleAngelMascot } from '@/components/FaithDecorations';
import { CatechistControlBar } from '@/features/presentation/CatechistControlBar';
import { CompletionScreen } from './CompletionScreen';
import { AngelMascotWidget } from '@/features/angel-mascot/AngelMascotWidget';

// Historical sessions keep their original renderer. New sessions only load ABCD.
const MysteryTilesGameView = React.lazy(() => import('@/features/mystery-tiles/MysteryTilesGameView').then((m) => ({ default: m.MysteryTilesGameView })));
const LuckyWheelGameView = React.lazy(() => import('@/features/lucky-wheel/LuckyWheelGameView').then((m) => ({ default: m.LuckyWheelGameView })));
const MountSinaiGameView = React.lazy(() => import('@/features/mount-sinai/MountSinaiGameView').then((m) => ({ default: m.MountSinaiGameView })));
const SurpriseGiftModal = React.lazy(() => import('@/features/surprise-gifts/SurpriseGiftModal').then((m) => ({ default: m.SurpriseGiftModal })));

interface GamePresentationPageProps {
  onExitToDashboard: () => void;
  onChooseOtherQuiz: () => void;
}

const OPTION_BADGE_COLORS: Record<OptionKey, string> = {
  A: 'bg-blue-600 text-white',
  B: 'bg-rose-600 text-white',
  C: 'bg-amber-500 text-white',
  D: 'bg-violet-600 text-white',
};

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

function getFluidQuestionStyle(
  text: string,
  hasImage: boolean
): React.CSSProperties {
  const len = text.length;
  if (hasImage) {
    if (len > 150) return { fontSize: 'clamp(1rem, 1.7vw, 1.25rem)', lineHeight: 1.35 };
    if (len > 90) return { fontSize: 'clamp(1.1rem, 2vw, 1.5rem)', lineHeight: 1.35 };
    return { fontSize: 'clamp(1.25rem, 2.3vw, 1.85rem)', lineHeight: 1.3 };
  }
  if (len > 200) return { fontSize: 'clamp(1.05rem, 1.8vw, 1.4rem)', lineHeight: 1.35 };
  if (len > 130) return { fontSize: 'clamp(1.2rem, 2.1vw, 1.65rem)', lineHeight: 1.35 };
  if (len > 75) return { fontSize: 'clamp(1.35rem, 2.5vw, 2rem)', lineHeight: 1.3 };
  return { fontSize: 'clamp(1.5rem, 2.9vw, 2.35rem)', lineHeight: 1.28 };
}

function getFluidOptionStyle(
  options: Record<OptionKey, string>
): React.CSSProperties {
  const maxLen = Math.max(
    options.A.length,
    options.B.length,
    options.C.length,
    options.D.length
  );
  if (maxLen > 100) return { fontSize: 'clamp(0.85rem, 1.25vw, 1rem)', lineHeight: 1.25 };
  if (maxLen > 65) return { fontSize: 'clamp(0.95rem, 1.45vw, 1.15rem)', lineHeight: 1.3 };
  if (maxLen > 35) return { fontSize: 'clamp(1.05rem, 1.7vw, 1.35rem)', lineHeight: 1.3 };
  return { fontSize: 'clamp(1.15rem, 1.95vw, 1.55rem)', lineHeight: 1.3 };
}

export const GamePresentationPage: React.FC<GamePresentationPageProps> = ({
  onExitToDashboard,
  onChooseOtherQuiz,
}) => {
  const {
    quizTitle,
    quizCategory,
    playableQuestions,
    currentIndex,
    phase,
    selectedOption,
    isTimeout,
    remainingTime,
    isTimerRunning,
    settings,
    teamAScore,
    teamBScore,
    activeTeam,
    angelMood,
    angelCustomMessage,
    selectOption,
    clearSelectedOption,
    revealAnswer,
    hideAnswer,
    nextQuestion,
    prevQuestion,
    toggleTimer,
    resetTimer,
    replayGame,
    exitGame,
    updateSettings,
    setActiveTeam,
    adjustTeamScore,
    openGiftBox,
  } = useGameStore();

  useGameTimer();

  const {
    isFullscreen,
    fullscreenError,
    toggleFullscreen,
    exitFullscreen,
    clearError,
  } = useFullscreen();

  const liturgicalInfo =
    LITURGICAL_SEASONS[settings.liturgicalSeason] || LITURGICAL_SEASONS.default;
  const stageBgClass =
    settings.liturgicalSeason && settings.liturgicalSeason !== 'default'
      ? `bg-gradient-to-b ${liturgicalInfo.bgGradient}`
      : 'bg-[#F3F5F8]';

  const totalQuestions = playableQuestions.length;
  const currentQuestion = playableQuestions[currentIndex];
  const hasTimer = settings.timePerQuestion > 0;
  const isRevealed = phase === 'answer_revealed';

  useEffect(() => {
    if (settings.bgmEnabled && phase !== 'completed' && phase !== 'idle') {
      audioManager.startBgm();
    } else {
      audioManager.stopBgm();
    }
    return () => {
      audioManager.stopBgm();
    };
  }, [settings.bgmEnabled, phase]);

  const handleRevealWithEffects = () => {
    if (phase === 'answer_revealed' || phase === 'completed') return;
    revealAnswer();

    if (settings.revealSoundEnabled) {
      audioManager.play('reveal');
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
          origin: { y: 0.7 },
        });
      } catch {
        // Ignore in headless tests
      }
    }
  };

  const handleOptionCardClick = (key: OptionKey) => {
    if (isRevealed) return;
    audioManager.play('select');
    selectOption(key);
  };

  useKeyboardShortcuts({
    enabled: phase !== 'idle' && phase !== 'completed',
    onToggleTimer: toggleTimer,
    onRevealAnswer: handleRevealWithEffects,
    onNextQuestion: nextQuestion,
    onPrevQuestion: prevQuestion,
    onResetTimer: resetTimer,
    onToggleFullscreen: toggleFullscreen,
    onExitFullscreen: exitFullscreen,
  });

  if (totalQuestions === 0 || !currentQuestion) {
    return (
      <div className="h-dvh w-screen overflow-hidden bg-[#F8F7F4] flex flex-col items-center justify-center p-6 text-center">
        <LittleAngelMascot className="w-16 h-16 mb-3" mood="thinking" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">
          Bộ câu hỏi này hiện chưa có câu hỏi nào
        </h2>
        <p className="text-sm text-slate-600 max-w-md mb-5">
          Vui lòng thêm câu hỏi vào bộ câu hỏi trước khi bắt đầu trình chiếu cho các em thiếu nhi.
        </p>
        <Button
          type="button"
          variant="default"
          size="lg"
          onClick={() => {
            exitGame();
            onExitToDashboard();
          }}
        >
          Quay về trang chủ
        </Button>
      </div>
    );
  }

  const progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);
  const wasWrongSelectionMade =
    isRevealed &&
    selectedOption !== null &&
    selectedOption !== currentQuestion.correctDisplayKey;

  const questionFluidStyle = getFluidQuestionStyle(
    currentQuestion.content,
    Boolean(currentQuestion.imageUrl)
  );
  const optionFluidStyle = getFluidOptionStyle(currentQuestion.options);

  return (
    <div
      data-testid="game-presentation-root"
      data-liturgical-season={settings.liturgicalSeason || 'default'}
      className={`h-dvh max-h-dvh w-screen overflow-hidden flex flex-col select-none ${stageBgClass} ${
        settings.reduceMotion ? 'reduce-motion' : ''
      }`}
    >
      {/* 1. SLIM, UNCLUTTERED TOP BAR (h-14 shrink-0) */}
      <header className="relative z-20 h-14 shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Quiz Title & Season Badge */}
        <div className="flex items-center gap-2 min-w-0 max-w-[38%]">
          <h1 className="truncate text-sm sm:text-base font-bold text-slate-900">
            {quizTitle}
          </h1>
          <Badge variant="neutral" className="hidden md:inline-flex shrink-0">
            {quizCategory}
          </Badge>
          {settings.liturgicalSeason &&
            settings.liturgicalSeason !== 'default' && (
              <Badge
                variant="warning"
                data-testid="liturgical-header-badge"
                className="shrink-0"
              >
                {liturgicalInfo.name}
              </Badge>
            )}
        </div>

        {/* Center: Clean Progress Bar + Optional 2-Team Scoreboard */}
        {phase !== 'completed' && (
          <div className="flex items-center gap-4">
            {settings.playMode === 'two-teams' && (
              <div className="hidden lg:flex items-center gap-2">
                <div
                  onClick={() => setActiveTeam('A')}
                  className={`cursor-pointer flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    activeTeam === 'A'
                      ? 'border-blue-600 bg-blue-50 text-blue-900'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <span>
                    {settings.teamAName}: {teamAScore}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustTeamScore('A', -10);
                    }}
                    className="rounded p-0.5 hover:bg-white"
                  >
                    <Minus className="w-2.5 h-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustTeamScore('A', 10);
                    }}
                    className="rounded p-0.5 hover:bg-white"
                  >
                    <Plus className="w-2.5 h-2.5" />
                  </button>
                </div>

                <div
                  onClick={() => setActiveTeam('B')}
                  className={`cursor-pointer flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    activeTeam === 'B'
                      ? 'border-rose-500 bg-rose-50 text-rose-900'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <span>
                    {settings.teamBName}: {teamBScore}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustTeamScore('B', -10);
                    }}
                    className="rounded p-0.5 hover:bg-white"
                  >
                    <Minus className="w-2.5 h-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustTeamScore('B', 10);
                    }}
                    className="rounded p-0.5 hover:bg-white"
                  >
                    <Plus className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col items-center w-36 sm:w-52">
              <div className="flex items-center justify-between w-full text-xs font-semibold text-slate-600 mb-1">
                <span>
                  Câu <strong className="text-slate-900">{currentIndex + 1}</strong>/{totalQuestions}
                </span>
                <span className="text-blue-600">{progressPercent}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Right: Clickable Timer Pill & Compact Fullscreen Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          {phase !== 'completed' && (
            hasTimer ? (
              <button
                type="button"
                onClick={toggleTimer}
                title="Bắt đầu / Tạm dừng đồng hồ (Space)"
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1 text-sm font-bold tabular-nums transition-colors ${
                  isTimeout
                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                    : remainingTime <= 5 && isTimerRunning
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{remainingTime}s</span>
                {!isTimerRunning && !isTimeout && !isRevealed && (
                  <span className="text-[10px] font-semibold text-slate-500">
                    (Dừng)
                  </span>
                )}
              </button>
            ) : (
              <Badge variant="success">Tự do</Badge>
            )
          )}

          {!isFullscreen && (
            <button
              type="button"
              onClick={toggleFullscreen}
              title="Toàn màn hình (F)"
              aria-label="Toàn màn hình"
              className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {fullscreenError && (
          <div className="absolute top-14 right-4 z-50 flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-900 shadow">
            <span>{fullscreenError}</span>
            <button type="button" onClick={clearError} className="underline">
              Đóng
            </button>
          </div>
        )}
      </header>

      {/* 2. MAIN CENTER STAGE */}
      <React.Suspense fallback={<div role="status" className="p-8 text-center">Đang mở phiên chơi…</div>}>{phase === 'completed' ? (
        <CompletionScreen
          quizTitle={quizTitle}
          quizCategory={quizCategory}
          totalQuestions={totalQuestions}
          settings={settings}
          teamAScore={teamAScore}
          teamBScore={teamBScore}
          onReplay={(opts) => replayGame(opts)}
          onBackHome={() => {
            exitGame();
            onExitToDashboard();
          }}
          onChooseOtherQuiz={() => {
            exitGame();
            onChooseOtherQuiz();
          }}
        />
      ) : settings.gameMode === 'mystery-tiles' ? (
        <MysteryTilesGameView />
      ) : settings.gameMode === 'lucky-wheel' ? (
        <LuckyWheelGameView />
      ) : settings.gameMode === 'mount-sinai' ? (
        <MountSinaiGameView />
      ) : (
        <main className="relative z-10 flex-1 min-h-0 w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 grid grid-rows-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-4 overflow-hidden">
          {/* QUESTION CARD: Crisp high-contrast white surface for TV/projector legibility */}
          <div
            className={`relative h-full w-full min-h-0 rounded-2xl border border-slate-200 bg-white px-6 sm:px-10 py-4 shadow-sm flex flex-col justify-between overflow-hidden ${
              isTimeout &&
              settings.shakeOnTimeoutEnabled &&
              !settings.reduceMotion &&
              !isRevealed
                ? 'animate-shake'
                : ''
            }`}
          >
            {/* Status Pill Row (Fixed h-8) */}
            <div className="h-8 shrink-0 flex items-center justify-center">
              {isTimeout && !isRevealed ? (
                <div
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-0.5 text-xs sm:text-sm font-semibold text-amber-900"
                >
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Hết giờ rồi! Giáo lý viên mời các em trả lời và bấm &ldquo;Hiện đáp án&rdquo;
                  </span>
                </div>
              ) : phase === 'displaying_question' ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-0.5 text-xs font-semibold text-slate-700">
                  <Hand className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  Mời các em xung phong giơ tay trả lời
                </span>
              ) : phase === 'waiting_for_answer' && selectedOption ? (
                <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-200 px-3.5 py-0.5 text-xs sm:text-sm font-semibold text-blue-900">
                  <span>
                    Đang đánh dấu lựa chọn của em: Đáp án {selectedOption}
                  </span>
                  <button
                    type="button"
                    onClick={clearSelectedOption}
                    className="inline-flex items-center gap-0.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:text-rose-600 border border-slate-200"
                  >
                    <XCircle className="w-3 h-3" />
                    Bỏ chọn
                  </button>
                </div>
              ) : isRevealed ? (
                <div
                  role="status"
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-0.5 text-xs sm:text-sm font-bold ${
                    wasWrongSelectionMade
                      ? 'bg-amber-50 text-amber-900 border border-amber-300'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                  }`}
                >
                  <span>
                    {wasWrongSelectionMade
                      ? 'Chúng mình cùng học thêm nhé!'
                      : 'Chính xác! Giỏi quá!'}
                  </span>
                </div>
              ) : null}
            </div>

            {/* Question Headline + Optional Image */}
            <div className="flex-1 min-h-0 flex flex-col sm:flex-row items-center justify-center gap-5 my-1 overflow-hidden">
              {currentQuestion.imageUrl && (
                <div className="shrink-0 flex justify-center max-h-full">
                  <img
                    src={currentQuestion.imageUrl}
                    alt="Hình minh họa câu hỏi"
                    className="max-h-28 sm:max-h-32 lg:max-h-36 w-auto rounded-xl border border-slate-200 object-contain bg-slate-50 p-1"
                  />
                </div>
              )}

              <div className="flex-1 min-w-0 max-h-full text-center flex items-center justify-center px-2 overflow-hidden">
                <h2
                  data-testid="presentation-question-content"
                  style={questionFluidStyle}
                  className="game-question break-words max-w-4xl"
                >
                  {currentQuestion.content}
                </h2>
              </div>
            </div>

            {/* Reserved Bottom Explanation / Bible Verse Slot (h-12 shrink-0, NEVER shifts layout) */}
            <div className="h-12 shrink-0 flex items-center justify-center border-t border-slate-100 pt-1.5">
              {isRevealed &&
              (currentQuestion.explanation || currentQuestion.bibleVerse) ? (
                <div className="w-full rounded-xl bg-emerald-50/70 border border-emerald-200 px-4 py-1 flex items-center justify-center gap-3 text-center">
                  {currentQuestion.explanation && (
                    <p className="text-xs sm:text-sm font-semibold text-emerald-950 truncate">
                      {currentQuestion.explanation}
                    </p>
                  )}
                  {currentQuestion.bibleVerse && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 shrink-0">
                      <BookOpen className="w-3.5 h-3.5" />
                      {currentQuestion.bibleVerse}
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  {isRevealed
                    ? 'Đã công bố đáp án đúng — nhấn Tiếp tục bên dưới'
                    : 'Chỉ Giáo lý viên mới có quyền công bố đáp án đúng'}
                </p>
              )}
            </div>
          </div>

          {/* 4 ANSWER CARDS (Responsive 1-col on mobile phones, 2x2 on tablet/desktop) */}
          <div className="h-full w-full min-h-0 grid grid-cols-1 sm:grid-cols-2 sm:grid-rows-2 gap-2.5 sm:gap-4 overflow-y-auto sm:overflow-hidden">
            {OPTION_KEYS.map((key) => {
              const optionText = currentQuestion.options[key];
              const isSelectedByChild = selectedOption === key;
              const isCorrectOption =
                currentQuestion.correctDisplayKey === key;

              let cardClass =
                'bg-white border-slate-200 hover:border-blue-400 hover:bg-slate-50/70 shadow-sm';
              if (!isRevealed && isSelectedByChild) {
                cardClass =
                  'bg-blue-50/70 border-blue-600 ring-2 ring-blue-200 shadow-sm';
              } else if (isRevealed) {
                if (isCorrectOption) {
                  cardClass =
                    'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200 shadow-sm';
                } else {
                  cardClass =
                    'bg-slate-100/70 border-slate-200 opacity-45 shadow-none';
                }
              }

              return (
                <button
                  key={key}
                  type="button"
                  data-testid={`answer-option-${key}`}
                  onClick={() => handleOptionCardClick(key)}
                  disabled={isRevealed}
                  className={`relative h-full w-full min-h-0 flex items-center gap-3.5 sm:gap-4 rounded-2xl border-2 px-4 sm:px-6 py-2.5 text-left transition-colors duration-150 overflow-hidden ${
                    !isRevealed ? 'cursor-pointer' : 'cursor-default'
                  } ${cardClass}`}
                >
                  <div
                    className={`flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl text-base sm:text-xl font-bold shadow-sm ${
                      isRevealed && isCorrectOption
                        ? 'bg-emerald-600 text-white'
                        : OPTION_BADGE_COLORS[key]
                    }`}
                  >
                    {key}
                  </div>

                  <div className="flex-1 min-w-0 max-h-full overflow-hidden flex items-center">
                    <p
                      style={optionFluidStyle}
                      className={`game-answer break-words line-clamp-3 ${
                        isRevealed && isCorrectOption
                          ? 'text-emerald-950'
                          : 'text-slate-900'
                      }`}
                    >
                      {optionText}
                    </p>
                  </div>

                  {!isRevealed && isSelectedByChild && (
                    <span className="shrink-0 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      Đang chọn
                    </span>
                  )}

                  {isRevealed && isCorrectOption && (
                    <div
                      data-testid={`correct-indicator-${key}`}
                      className="flex items-center gap-1 shrink-0 text-emerald-600"
                    >
                      <CheckCircle2 className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.5]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </main>
      )}</React.Suspense>

      {/* 3. MINIMAL CATECHIST CONTROL BAR AT BOTTOM */}
      {phase !== 'completed' && (
        <CatechistControlBar
          currentIndex={currentIndex}
          totalQuestions={totalQuestions}
          phase={phase}
          isTimerRunning={isTimerRunning}
          hasTimer={hasTimer}
          isFullscreen={isFullscreen}
          settings={settings}
          onPrev={prevQuestion}
          onNext={nextQuestion}
          onToggleTimer={toggleTimer}
          onResetTimer={resetTimer}
          onRevealAnswer={handleRevealWithEffects}
          onHideAnswer={hideAnswer}
          onToggleFullscreen={toggleFullscreen}
          onUpdateSettings={updateSettings}
          onExitGame={() => {
            exitGame();
            onExitToDashboard();
          }}
          onOpenGiftBox={() => openGiftBox()}
        />
      )}

      {/* 4. CROSS-CUTTING 3D ANGEL MASCOT & 3D SURPRISE GIFT BOX */}
      <AngelMascotWidget
        config={settings.angelMascot}
        mood={angelMood}
        customMessage={angelCustomMessage}
        reduceMotion={settings.reduceMotion}
        avoidBottomBar={settings.gameMode === 'mount-sinai'}
        onToggleDialogue={(show) =>
          updateSettings({
            angelMascot: {
              ...settings.angelMascot,
              showDialogue: show,
            },
          })
        }
      />
      {settings.surpriseGift.enabled && <React.Suspense fallback={null}><SurpriseGiftModal /></React.Suspense>}
    </div>
  );
};
