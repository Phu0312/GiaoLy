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
import {
  FaithBackgroundDecorations,
  LittleAngelMascot,
} from '@/components/FaithDecorations';
import { CatechistControlBar } from '@/features/presentation/CatechistControlBar';
import { CompletionScreen } from './CompletionScreen';
import { AngelMascotWidget } from '@/features/angel-mascot/AngelMascotWidget';

// Historical sessions keep their original renderer. New sessions only load ABCD.
const MysteryTilesGameView = React.lazy(() =>
  import('@/features/mystery-tiles/MysteryTilesGameView').then((m) => ({
    default: m.MysteryTilesGameView,
  }))
);
const LuckyWheelGameView = React.lazy(() =>
  import('@/features/lucky-wheel/LuckyWheelGameView').then((m) => ({
    default: m.LuckyWheelGameView,
  }))
);
const MountSinaiGameView = React.lazy(() =>
  import('@/features/mount-sinai/MountSinaiGameView').then((m) => ({
    default: m.MountSinaiGameView,
  }))
);
const SurpriseGiftModal = React.lazy(() =>
  import('@/features/surprise-gifts/SurpriseGiftModal').then((m) => ({
    default: m.SurpriseGiftModal,
  }))
);

interface GamePresentationPageProps {
  onExitToDashboard: () => void;
  onChooseOtherQuiz: () => void;
}

const OPTION_CARD_THEMES: Record<
  OptionKey,
  { idle: string; selected: string; badge: string; text: string }
> = {
  A: {
    idle: 'bg-[#B9DDEB]/75 border-[#82B6CC] hover:bg-[#B9DDEB] hover:border-[#5D96AF]',
    selected: 'bg-[#B9DDEB] border-[#2C5E73] ring-2 ring-[#82B6CC]',
    badge: 'bg-[#2C5E73] text-[#FFF9EE]',
    text: 'text-[#1D3542]',
  },
  B: {
    idle: 'bg-[#EFCBD1]/75 border-[#D69CA6] hover:bg-[#EFCBD1] hover:border-[#B6707D]',
    selected: 'bg-[#EFCBD1] border-[#8C3D4B] ring-2 ring-[#D69CA6]',
    badge: 'bg-[#8C3D4B] text-[#FFF9EE]',
    text: 'text-[#421C23]',
  },
  C: {
    idle: 'bg-[#F5DE9B]/80 border-[#D9BA62] hover:bg-[#F5DE9B] hover:border-[#B89335]',
    selected: 'bg-[#F5DE9B] border-[#876016] ring-2 ring-[#D9BA62]',
    badge: 'bg-[#876016] text-[#FFF9EE]',
    text: 'text-[#3F2C0A]',
  },
  D: {
    idle: 'bg-[#C7D9B7]/80 border-[#99B882] hover:bg-[#C7D9B7] hover:border-[#6F9456]',
    selected: 'bg-[#C7D9B7] border-[#365E30] ring-2 ring-[#99B882]',
    badge: 'bg-[#365E30] text-[#FFF9EE]',
    text: 'text-[#1E361B]',
  },
};

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

function getFluidQuestionStyle(
  text: string,
  hasImage: boolean
): React.CSSProperties {
  const len = text.length;
  if (hasImage) {
    if (len > 150) return { fontSize: 'clamp(1.05rem, 1.8vw, 1.35rem)', lineHeight: 1.35 };
    if (len > 90) return { fontSize: 'clamp(1.15rem, 2.1vw, 1.6rem)', lineHeight: 1.35 };
    return { fontSize: 'clamp(1.3rem, 2.4vw, 1.95rem)', lineHeight: 1.3 };
  }
  if (len > 200) return { fontSize: 'clamp(1.1rem, 1.9vw, 1.5rem)', lineHeight: 1.35 };
  if (len > 130) return { fontSize: 'clamp(1.25rem, 2.2vw, 1.75rem)', lineHeight: 1.35 };
  if (len > 75) return { fontSize: 'clamp(1.4rem, 2.6vw, 2.15rem)', lineHeight: 1.3 };
  return { fontSize: 'clamp(1.55rem, 3vw, 2.5rem)', lineHeight: 1.28 };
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
  if (maxLen > 100) return { fontSize: 'clamp(0.9rem, 1.3vw, 1.05rem)', lineHeight: 1.25 };
  if (maxLen > 65) return { fontSize: 'clamp(1rem, 1.5vw, 1.2rem)', lineHeight: 1.3 };
  if (maxLen > 35) return { fontSize: 'clamp(1.1rem, 1.75vw, 1.4rem)', lineHeight: 1.3 };
  return { fontSize: 'clamp(1.2rem, 2.05vw, 1.6rem)', lineHeight: 1.3 };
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
      : 'bg-gradient-to-b from-[#FFF6E5] via-[#FFF9EE] to-[#F5E9D5]';

  const totalQuestions = playableQuestions.length;
  const currentQuestion = playableQuestions[currentIndex];
  const hasTimer = settings.timePerQuestion > 0;
  const isRevealed = phase === 'answer_revealed';

  useEffect(() => {
    return () => {
      try {
        confetti.reset();
      } catch {
        // Ignore in headless tests
      }
    };
  }, []);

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
      <div className="h-dvh w-screen overflow-hidden bg-[#FFF9EE] flex flex-col items-center justify-center p-6 text-center">
        <LittleAngelMascot className="w-16 h-16 mb-3" mood="thinking" />
        <h2 className="font-serif text-xl font-bold text-[#3D2C1E] mb-2">
          Bộ câu hỏi này hiện chưa có câu hỏi nào
        </h2>
        <p className="text-sm text-[#5B4636] max-w-md mb-5">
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
      className={`relative h-dvh max-h-dvh w-screen overflow-hidden flex flex-col select-none ${stageBgClass} ${
        settings.reduceMotion ? 'reduce-motion' : ''
      }`}
    >
      {/* Gentle outer clouds & stars backdrop (never overlaps question/answers) */}
      <FaithBackgroundDecorations />

      {/* 1. TOP BAR: Quiz Title, Question Counter & Timer */}
      <header className="relative z-20 h-14 shrink-0 border-b border-[#E5D5BE] bg-[#FFFCF7]/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 max-w-[40%]">
          <h1 className="truncate font-serif text-sm sm:text-base font-bold text-[#3D2C1E]">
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

        {/* Center: Question Counter + Progress */}
        {phase !== 'completed' && (
          <div className="flex items-center gap-4">
            {settings.playMode === 'two-teams' && (
              <div className="hidden lg:flex items-center gap-2">
                <div
                  onClick={() => setActiveTeam('A')}
                  className={`cursor-pointer flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    activeTeam === 'A'
                      ? 'border-[#2C5E73] bg-[#B9DDEB]/60 text-[#1D3542]'
                      : 'border-[#DECBB2] bg-[#FFFCF7] text-[#5B4636]'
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
                      ? 'border-[#8C3D4B] bg-[#EFCBD1]/65 text-[#421C23]'
                      : 'border-[#DECBB2] bg-[#FFFCF7] text-[#5B4636]'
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
              <div className="flex items-center justify-between w-full text-xs font-semibold text-[#5B4636] mb-1">
                <span>
                  Câu <strong className="text-[#3D2C1E]">{currentIndex + 1}</strong>/{totalQuestions}
                </span>
                <span className="text-[#9A7438]">{progressPercent}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAD8BA]">
                <div
                  className="h-full rounded-full bg-[#C7A46A] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Right: Timer Pill & Fullscreen */}
        <div className="flex items-center gap-2 shrink-0">
          {phase !== 'completed' &&
            (hasTimer ? (
              <button
                type="button"
                onClick={toggleTimer}
                title="Bắt đầu / Tạm dừng đồng hồ (Space)"
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1 text-sm font-bold tabular-nums transition-colors ${
                  isTimeout
                    ? 'border-[#DDA8B1] bg-[#EFCBD1]/70 text-[#7A222E]'
                    : remainingTime <= 5 && isTimerRunning
                      ? 'border-[#DFC06B] bg-[#F5DE9B] text-[#5C4112]'
                      : 'border-[#DECBB2] bg-[#F5E9D5]/85 text-[#3D2C1E] hover:bg-[#F5E9D5]'
                }`}
              >
                <Clock className="w-4 h-4 text-[#9A7438]" />
                <span>{remainingTime}s</span>
                {!isTimerRunning && !isTimeout && !isRevealed && (
                  <span className="text-[10px] font-semibold text-[#7A6352]">
                    (Dừng)
                  </span>
                )}
              </button>
            ) : (
              <Badge variant="success">Không giới hạn giờ</Badge>
            ))}

          {!isFullscreen && (
            <button
              type="button"
              onClick={toggleFullscreen}
              title="Toàn màn hình (F)"
              aria-label="Toàn màn hình"
              className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DECBB2] bg-[#FFFCF7] text-[#5B4636] hover:bg-[#F5E9D5]"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {fullscreenError && (
          <div className="absolute top-14 right-4 z-50 flex items-center gap-2 rounded-lg bg-[#F5DE9B] border border-[#DFC06B] px-3 py-1.5 text-xs font-semibold text-[#5C4112] shadow">
            <span>{fullscreenError}</span>
            <button type="button" onClick={clearError} className="underline">
              Đóng
            </button>
          </div>
        )}
      </header>

      {/* 2. MAIN CENTER STAGE */}
      <React.Suspense
        fallback={
          <div role="status" className="p-8 text-center text-[#5B4636]">
            Đang mở phiên chơi…
          </div>
        }
      >
        {phase === 'completed' ? (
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
            {/* CENTER QUESTION CARD */}
            <div
              className={`relative h-full w-full min-h-0 rounded-3xl border-2 border-[#DFC9A8] bg-[#FFFCF7] px-6 sm:px-10 py-4 shadow-storybook flex flex-col justify-between overflow-hidden ${
                isTimeout &&
                settings.shakeOnTimeoutEnabled &&
                !settings.reduceMotion &&
                !isRevealed
                  ? 'animate-shake'
                  : ''
              }`}
            >
              {/* Status Pill Row with Inline Little Angel Mascot */}
              <div className="h-9 shrink-0 flex items-center justify-center gap-2">
                {settings.angelMascot.enabled && (
                  <LittleAngelMascot
                    className="w-8 h-8 shrink-0 2xl:hidden"
                    mood={
                      isRevealed
                        ? 'cheering'
                        : isTimeout
                          ? 'thinking'
                          : 'happy'
                    }
                  />
                )}
                {isTimeout && !isRevealed ? (
                  <div
                    role="status"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DFC06B] bg-[#F5DE9B]/75 px-3.5 py-0.5 text-xs sm:text-sm font-semibold text-[#5C4112]"
                  >
                    <AlertCircle className="w-4 h-4 text-[#9A631A] shrink-0" />
                    <span>
                      Hết giờ rồi! Giáo lý viên mời các em trả lời và bấm &ldquo;Hiện đáp án&rdquo;
                    </span>
                  </div>
                ) : phase === 'displaying_question' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5E9D5] border border-[#E5D5BE] px-3.5 py-0.5 text-xs font-semibold text-[#5B4636]">
                    <Hand className="w-3.5 h-3.5 text-[#9A7438] shrink-0" />
                    Mời các em giơ tay trả lời
                  </span>
                ) : phase === 'waiting_for_answer' && selectedOption ? (
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#B9DDEB]/65 border border-[#82B6CC] px-3.5 py-0.5 text-xs sm:text-sm font-semibold text-[#1D3542]">
                    <span>
                      Đang đánh dấu lựa chọn của em: Đáp án {selectedOption}
                    </span>
                    <button
                      type="button"
                      onClick={clearSelectedOption}
                      className="inline-flex items-center gap-0.5 rounded-full bg-[#FFFCF7] px-2 py-0.5 text-[11px] font-semibold text-[#5B4636] hover:text-[#A63434] border border-[#DECBB2]"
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
                        ? 'bg-[#F5DE9B]/80 text-[#5C4112] border border-[#DFC06B]'
                        : 'bg-[#C7D9B7]/85 text-[#223B1E] border border-[#99B882]'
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
                      className="max-h-28 sm:max-h-32 lg:max-h-36 w-auto rounded-2xl border border-[#E5D5BE] object-contain bg-[#FFF9EE] p-1.5"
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

              {/* Reserved Bottom Explanation / Bible Verse Slot */}
              <div className="h-12 shrink-0 flex items-center justify-center border-t border-[#EFE3D2] pt-1.5">
                {isRevealed &&
                (currentQuestion.explanation || currentQuestion.bibleVerse) ? (
                  <div className="w-full rounded-xl bg-[#C7D9B7]/45 border border-[#99B882] px-4 py-1 flex items-center justify-center gap-3 text-center">
                    {currentQuestion.explanation && (
                      <p className="text-xs sm:text-sm font-semibold text-[#223B1E] truncate">
                        {currentQuestion.explanation}
                      </p>
                    )}
                    {currentQuestion.bibleVerse && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#284A24] shrink-0">
                        <BookOpen className="w-3.5 h-3.5" />
                        {currentQuestion.bibleVerse}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#9A8573]">
                    {isRevealed
                      ? 'Đã công bố đáp án đúng — nhấn Câu tiếp theo bên dưới'
                      : 'Giáo lý viên nhấn “Hiện đáp án” khi các em đã trả lời xong'}
                  </p>
                )}
              </div>
            </div>

            {/* BOTTOM 4 PASTEL ANSWER CARDS */}
            <div className="h-full w-full min-h-0 grid grid-cols-1 sm:grid-cols-2 sm:grid-rows-2 gap-3 sm:gap-4 overflow-y-auto sm:overflow-hidden">
              {OPTION_KEYS.map((key) => {
                const optionText = currentQuestion.options[key];
                const isSelectedByChild = selectedOption === key;
                const isCorrectOption =
                  currentQuestion.correctDisplayKey === key;
                const theme = OPTION_CARD_THEMES[key];

                let cardClass = `${theme.idle} shadow-sm`;
                if (!isRevealed && isSelectedByChild) {
                  cardClass = `${theme.selected} shadow-sm`;
                } else if (isRevealed) {
                  if (isCorrectOption) {
                    cardClass =
                      'bg-[#C7D9B7] border-[#3B6E45] ring-2 ring-[#8BB37E] shadow-sm';
                  } else {
                    cardClass =
                      'bg-[#F5E9D5]/55 border-[#E5D5BE] opacity-45 shadow-none';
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
                      className={`flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl text-base sm:text-xl font-extrabold shadow-sm ${
                        isRevealed && isCorrectOption
                          ? 'bg-[#3B6E45] text-[#FFF9EE]'
                          : theme.badge
                      }`}
                    >
                      {key}
                    </div>

                    <div className="flex-1 min-w-0 max-h-full overflow-hidden flex items-center">
                      <p
                        style={optionFluidStyle}
                        className={`game-answer break-words line-clamp-3 ${
                          isRevealed && isCorrectOption
                            ? 'text-[#1E361B]'
                            : theme.text
                        }`}
                      >
                        {optionText}
                      </p>
                    </div>

                    {!isRevealed && isSelectedByChild && (
                      <span className="shrink-0 rounded-full bg-[#3D2C1E] px-2.5 py-0.5 text-[11px] font-semibold text-[#FFF9EE]">
                        Đang chọn
                      </span>
                    )}

                    {isRevealed && isCorrectOption && (
                      <div
                        data-testid={`correct-indicator-${key}`}
                        className="flex items-center gap-1 shrink-0 text-[#2E5A36]"
                      >
                        <CheckCircle2 className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.5]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </main>
        )}
      </React.Suspense>

      {/* 3. CATECHIST CONTROL BAR */}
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

      {/* 4. LITTLE ANGEL MASCOT */}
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
      {settings.surpriseGift.enabled && (
        <React.Suspense fallback={null}>
          <SurpriseGiftModal />
        </React.Suspense>
      )}
    </div>
  );
};
