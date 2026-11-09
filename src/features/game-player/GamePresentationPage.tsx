import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Clock,
  CheckCircle2,
  Eye,
  ChevronRight,
  BookOpen,
  Sparkles,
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
import { APP_THEMES } from '@/utils/themes';
import { Button } from '@/components/ui/button';
import { LittleAngelMascot } from '@/components/FaithDecorations';
import { CatechistControlBar } from '@/features/presentation/CatechistControlBar';
import { CompletionScreen } from './CompletionScreen';

interface GamePresentationPageProps {
  onExitToDashboard: () => void;
  onChooseOtherQuiz: () => void;
}

const ANSWER_CARD_STYLES: Record<
  OptionKey,
  {
    bg: string;
    border: string;
    shadow: string;
    badgeBg: string;
    text: string;
  }
> = {
  A: {
    bg: 'bg-[#BDE7FF]',
    border: 'border-sky-300 hover:border-sky-500',
    shadow: 'shadow-card-blue',
    badgeBg: 'bg-sky-600 text-white',
    text: 'text-sky-950',
  },
  B: {
    bg: 'bg-[#FFD6E7]',
    border: 'border-pink-300 hover:border-pink-500',
    shadow: 'shadow-card-pink',
    badgeBg: 'bg-pink-600 text-white',
    text: 'text-pink-950',
  },
  C: {
    bg: 'bg-[#FFF1B8]',
    border: 'border-amber-300 hover:border-amber-500',
    shadow: 'shadow-card-yellow',
    badgeBg: 'bg-amber-600 text-white',
    text: 'text-amber-950',
  },
  D: {
    bg: 'bg-[#E5D5FF]',
    border: 'border-purple-300 hover:border-purple-500',
    shadow: 'shadow-card-purple',
    badgeBg: 'bg-purple-600 text-white',
    text: 'text-purple-950',
  },
};

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

/**
 * Computes fluid CSS clamp() font-size style based on both question length,
 * image presence, and laptop viewport height/width (vh / vw) so every question
 * fits inside the fixed Question Box without ever overflowing or shifting layout.
 */
function getFluidQuestionStyle(
  text: string,
  hasImage: boolean
): React.CSSProperties {
  const len = text.length;
  if (hasImage) {
    if (len > 150) return { fontSize: 'clamp(0.95rem, 1.7vw, 1.25rem)', lineHeight: 1.35 };
    if (len > 90) return { fontSize: 'clamp(1.05rem, 2vw, 1.5rem)', lineHeight: 1.35 };
    return { fontSize: 'clamp(1.2rem, 2.3vw, 1.85rem)', lineHeight: 1.3 };
  }
  if (len > 200) return { fontSize: 'clamp(1rem, 1.8vw, 1.35rem)', lineHeight: 1.35 };
  if (len > 130) return { fontSize: 'clamp(1.15rem, 2.1vw, 1.65rem)', lineHeight: 1.35 };
  if (len > 75) return { fontSize: 'clamp(1.25rem, 2.5vw, 2rem)', lineHeight: 1.3 };
  return { fontSize: 'clamp(1.4rem, 2.9vw, 2.35rem)', lineHeight: 1.28 };
}

/**
 * Computes fluid CSS clamp() font-size style for all 4 answer options based on
 * the longest option in the current question so all 4 cards look uniform and fit any laptop screen.
 */
function getFluidOptionStyle(
  options: Record<OptionKey, string>
): React.CSSProperties {
  const maxLen = Math.max(
    options.A.length,
    options.B.length,
    options.C.length,
    options.D.length
  );
  if (maxLen > 100) return { fontSize: 'clamp(0.8rem, 1.25vw, 1rem)', lineHeight: 1.25 };
  if (maxLen > 65) return { fontSize: 'clamp(0.9rem, 1.45vw, 1.15rem)', lineHeight: 1.3 };
  if (maxLen > 35) return { fontSize: 'clamp(1rem, 1.7vw, 1.35rem)', lineHeight: 1.3 };
  return { fontSize: 'clamp(1.1rem, 1.95vw, 1.55rem)', lineHeight: 1.3 };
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
  } = useGameStore();

  useGameTimer();

  const {
    isFullscreen,
    fullscreenError,
    toggleFullscreen,
    exitFullscreen,
    clearError,
  } = useFullscreen();

  const currentTheme = APP_THEMES[settings.theme] || APP_THEMES['little-angel'];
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

    if (settings.confettiEnabled && !settings.reduceMotion) {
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
      <div className="h-dvh w-screen overflow-hidden flex flex-col items-center justify-center p-6 text-center">
        <LittleAngelMascot className="w-20 h-20 mb-3" mood="thinking" />
        <h2 className="text-2xl font-black text-slate-800 mb-2">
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
      className={`h-dvh max-h-dvh w-screen overflow-hidden flex flex-col select-none bg-gradient-to-br ${currentTheme.bgGradient} ${
        settings.reduceMotion ? 'reduce-motion' : ''
      }`}
    >
      {/* 1. FIXED-HEIGHT TOP BAR (h-13 shrink-0) */}
      <header className="relative z-20 h-13 shrink-0 border-b-2 border-[#BDE7FF] bg-white/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Logo & Quiz Title */}
        <div className="flex items-center gap-2.5 min-w-0 max-w-[35%]">
          <LittleAngelMascot className="w-9 h-9 shrink-0" mood="happy" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-[#BDE7FF] px-2 py-0.2 text-[10px] font-black text-sky-900 truncate">
                {quizCategory}
              </span>
            </div>
            <h1 className="truncate text-sm sm:text-base font-black text-slate-800 leading-tight">
              {quizTitle}
            </h1>
          </div>
        </div>

        {/* Center: Progress Bar + Optional 2-Teams Scoreboard */}
        {phase !== 'completed' && (
          <div className="flex items-center gap-4">
            {settings.playMode === 'two-teams' && (
              <div className="hidden lg:flex items-center gap-2">
                <div
                  onClick={() => setActiveTeam('A')}
                  className={`cursor-pointer flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-1 text-xs font-black ${
                    activeTeam === 'A'
                      ? 'border-sky-500 bg-[#BDE7FF] text-sky-950'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span>
                    👼 {settings.teamAName}: {teamAScore}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustTeamScore('A', -10);
                    }}
                    className="rounded bg-white/80 p-0.5 hover:bg-white"
                  >
                    <Minus className="w-2.5 h-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustTeamScore('A', 10);
                    }}
                    className="rounded bg-white/80 p-0.5 hover:bg-white"
                  >
                    <Plus className="w-2.5 h-2.5" />
                  </button>
                </div>

                <div
                  onClick={() => setActiveTeam('B')}
                  className={`cursor-pointer flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-1 text-xs font-black ${
                    activeTeam === 'B'
                      ? 'border-pink-500 bg-[#FFD6E7] text-pink-950'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span>
                    ⭐ {settings.teamBName}: {teamBScore}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustTeamScore('B', -10);
                    }}
                    className="rounded bg-white/80 p-0.5 hover:bg-white"
                  >
                    <Minus className="w-2.5 h-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustTeamScore('B', 10);
                    }}
                    className="rounded bg-white/80 p-0.5 hover:bg-white"
                  >
                    <Plus className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col items-center w-36 sm:w-52">
              <div className="flex items-center justify-between w-full text-xs font-black text-slate-700 mb-0.5">
                <span>
                  Câu{' '}
                  <strong className="text-sky-600 text-sm">
                    {currentIndex + 1}
                  </strong>
                  /{totalQuestions}
                </span>
                <span className="text-sky-700">{progressPercent}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 via-pink-400 to-amber-400 transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Right: Countdown Timer & Fullscreen */}
        <div className="flex items-center gap-2 shrink-0">
          {phase !== 'completed' && (
            <>
              {hasTimer ? (
                <div
                  onClick={toggleTimer}
                  title="Bấm để Bắt đầu / Tạm dừng đồng hồ"
                  className={`cursor-pointer flex items-center gap-1.5 rounded-xl border-2 px-3 py-1 font-black transition-colors ${
                    isTimeout
                      ? 'border-rose-400 bg-rose-100 text-rose-800'
                      : remainingTime <= 5 && isTimerRunning
                        ? 'border-amber-400 bg-[#FFF1B8] text-amber-950'
                        : 'border-sky-300 bg-[#BDE7FF]/50 text-sky-950'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span className="text-base sm:text-lg tabular-nums">
                    {remainingTime}s
                  </span>
                  {!isTimerRunning && !isTimeout && !isRevealed && (
                    <span className="text-[10px] bg-white/90 px-1.5 py-0.5 rounded-full text-slate-600">
                      Dừng
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1 rounded-xl border border-emerald-200 bg-[#CFF5D2]/50 px-2.5 py-1 text-xs font-extrabold text-emerald-900">
                  <Clock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tự do</span>
                </div>
              )}
            </>
          )}

          {!isFullscreen && (
            <Button
              type="button"
              variant="pastelBlue"
              size="sm"
              onClick={toggleFullscreen}
              title="Bật chế độ Toàn màn hình (Phím F)"
              className="h-8 px-2.5 text-xs"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Toàn màn hình</span>
            </Button>
          )}
        </div>

        {/* Fullscreen Fallback Floating Pill */}
        {fullscreenError && (
          <div className="absolute top-13 right-4 z-50 flex items-center gap-2 rounded-xl bg-amber-100 border border-amber-300 px-3 py-1.5 text-xs font-bold text-amber-900 shadow-md">
            <span>{fullscreenError}</span>
            <button
              type="button"
              onClick={clearError}
              className="underline font-extrabold"
            >
              Đóng
            </button>
          </div>
        )}
      </header>

      {/* 2. MAIN LAPTOP-LOCKED STAGE: Proportional 2-Row CSS Grid so Question & 4 Answers NEVER shift or overflow any laptop screen */}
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
      ) : (
        <main className="relative z-10 flex-1 min-h-0 w-full max-w-6xl mx-auto px-4 sm:px-6 py-2.5 grid grid-rows-[minmax(0,1.18fr)_minmax(0,0.82fr)] gap-2.5 overflow-hidden">
          {/* ROW 1: QUESTION DISPLAY CARD (Locked grid cell) */}
          <div
            className={`relative h-full w-full min-h-0 rounded-3xl border-3 border-[#BDE7FF] bg-white/95 px-5 sm:px-8 py-2.5 sm:py-3.5 shadow-cute flex flex-col justify-between overflow-hidden ${
              isTimeout &&
              settings.shakeOnTimeoutEnabled &&
              !settings.reduceMotion &&
              !isRevealed
                ? 'animate-shake'
                : ''
            }`}
          >
            {/* Top Status Row inside Question Card (Fixed height h-8 shrink-0) */}
            <div className="h-8 shrink-0 flex items-center justify-center">
              {isTimeout && !isRevealed ? (
                <div
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-400 bg-[#FFF1B8] px-3.5 py-0.5 text-xs sm:text-sm font-black text-amber-950"
                >
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Hết giờ rồi! Giáo lý viên mời các em trả lời và bấm "HIỆN ĐÁP ÁN ĐÚNG" nhé!
                  </span>
                </div>
              ) : phase === 'displaying_question' ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1B8] px-3.5 py-0.5 text-xs sm:text-sm font-black text-amber-900 border border-amber-300">
                  <Hand className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  Bạn nào biết đáp án nào? Giơ tay xung phong nhé!
                </span>
              ) : phase === 'waiting_for_answer' && selectedOption ? (
                <div className="inline-flex items-center gap-2 rounded-full bg-[#BDE7FF] px-3.5 py-0.5 text-xs sm:text-sm font-black text-sky-950 border border-sky-400">
                  <span>
                    ✨ Đang đánh dấu lựa chọn của em: Đáp án {selectedOption}
                  </span>
                  <button
                    type="button"
                    onClick={clearSelectedOption}
                    className="inline-flex items-center gap-0.5 rounded-full bg-white/90 px-2 py-0.5 text-[11px] text-rose-700 hover:bg-white"
                  >
                    <XCircle className="w-3 h-3" />
                    Bỏ chọn
                  </button>
                </div>
              ) : isRevealed ? (
                <div
                  role="status"
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-0.5 text-xs sm:text-sm font-black ${
                    wasWrongSelectionMade
                      ? 'bg-[#FFF1B8] text-amber-950 border-2 border-amber-400'
                      : 'bg-[#CFF5D2] text-emerald-950 border-2 border-emerald-400'
                  }`}
                >
                  <span>{wasWrongSelectionMade ? '💡' : '🎉'}</span>
                  <span>
                    {wasWrongSelectionMade
                      ? 'Chúng mình cùng học thêm nhé!'
                      : 'Chính xác! Giỏi quá!'}
                  </span>
                </div>
              ) : null}
            </div>

            {/* Center Question Content & Optional Illustration (flex-1 min-h-0) */}
            <div className="flex-1 min-h-0 flex flex-col sm:flex-row items-center justify-center gap-4 my-1 overflow-hidden">
              {currentQuestion.imageUrl && (
                <div className="shrink-0 flex justify-center max-h-full">
                  <img
                    src={currentQuestion.imageUrl}
                    alt="Hình minh họa câu hỏi"
                    className="max-h-24 sm:max-h-28 lg:max-h-32 w-auto rounded-2xl border-2 border-sky-100 object-contain bg-slate-50/50 p-1"
                  />
                </div>
              )}

              <div className="flex-1 min-w-0 max-h-full text-center flex items-center justify-center px-2 overflow-hidden">
                <h2
                  data-testid="presentation-question-content"
                  style={questionFluidStyle}
                  className="font-black text-slate-800 break-words max-w-4xl"
                >
                  {currentQuestion.content}
                </h2>
              </div>
            </div>

            {/* Bottom Reserved Slot inside Question Card for Explanation / Bible Verse OR Action Prompt (Fixed height h-14 shrink-0 so layout NEVER shifts!) */}
            <div className="h-14 shrink-0 flex items-center justify-between gap-3 border-t border-slate-100 pt-1.5">
              <div className="flex-1 min-w-0">
                {isRevealed &&
                (currentQuestion.explanation || currentQuestion.bibleVerse) ? (
                  <div className="rounded-xl border border-emerald-300 bg-[#CFF5D2]/60 px-3 py-1 text-left">
                    {currentQuestion.explanation && (
                      <p className="text-xs sm:text-sm font-extrabold text-emerald-950 line-clamp-1 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">
                          {currentQuestion.explanation}
                        </span>
                      </p>
                    )}
                    {currentQuestion.bibleVerse && (
                      <p className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                        <BookOpen className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          Trích dẫn: {currentQuestion.bibleVerse}
                        </span>
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm font-bold text-slate-400 truncate">
                    {!isRevealed
                      ? '💡 Giáo lý viên có thể bấm chọn đáp án của thiếu nhi hoặc bấm công bố đáp án bên phải.'
                      : '✨ Đã công bố đáp án đúng.'}
                  </p>
                )}
              </div>

              {/* Primary Action Button anchored in the fixed slot */}
              <div className="shrink-0">
                {!isRevealed ? (
                  <Button
                    type="button"
                    variant="emerald"
                    size="default"
                    data-testid="btn-reveal-answer-main"
                    onClick={handleRevealWithEffects}
                    className="h-10 px-5 text-xs sm:text-sm font-black shadow-md"
                  >
                    <Eye className="w-4 h-4" />
                    HIỆN ĐÁP ÁN ĐÚNG
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    data-testid="btn-next-question-main"
                    onClick={nextQuestion}
                    className="h-10 px-5 text-xs sm:text-sm font-black shadow-md"
                  >
                    <span>
                      {currentIndex + 1 >= totalQuestions
                        ? 'HOÀN THÀNH BÀI HỌC'
                        : 'CÂU TIẾP THEO'}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* ROW 2: 4 PROPORTIONAL PASTEL ANSWER CARDS (2x2 Grid filling the bottom grid row cleanly) */}
          <div className="h-full w-full min-h-0 grid grid-cols-2 grid-rows-2 gap-2.5 sm:gap-3.5">
            {OPTION_KEYS.map((key) => {
              const style = ANSWER_CARD_STYLES[key];
              const optionText = currentQuestion.options[key];
              const isSelectedByChild = selectedOption === key;
              const isCorrectOption =
                currentQuestion.correctDisplayKey === key;

              let cardClass = `${style.bg} ${style.border} ${style.shadow}`;
              if (!isRevealed && isSelectedByChild) {
                cardClass = `${style.bg} border-slate-800 ring-4 ring-sky-400 shadow-md`;
              } else if (isRevealed) {
                if (isCorrectOption) {
                  cardClass =
                    'bg-[#CFF5D2] border-emerald-500 ring-4 ring-emerald-300 shadow-card-green';
                } else {
                  cardClass =
                    'bg-slate-100/80 border-slate-200 opacity-45 shadow-none';
                }
              }

              return (
                <button
                  key={key}
                  type="button"
                  data-testid={`answer-option-${key}`}
                  onClick={() => handleOptionCardClick(key)}
                  disabled={isRevealed}
                  className={`group relative h-full w-full min-h-0 flex items-center gap-3 sm:gap-4 rounded-2xl sm:rounded-3xl border-3 px-3.5 sm:px-5 py-2 text-left transition-colors duration-150 overflow-hidden ${
                    !isRevealed ? 'cursor-pointer' : 'cursor-default'
                  } ${cardClass}`}
                >
                  {/* Letter Badge A / B / C / D */}
                  <div
                    className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl text-base sm:text-xl font-black shadow-sm ${
                      isRevealed && isCorrectOption
                        ? 'bg-emerald-600 text-white'
                        : style.badgeBg
                    }`}
                  >
                    {key}
                  </div>

                  {/* Option Text with automatic fluid clamp() font sizing */}
                  <div className="flex-1 min-w-0 max-h-full overflow-hidden flex items-center">
                    <p
                      style={optionFluidStyle}
                      className={`font-black break-words line-clamp-3 ${
                        isRevealed && isCorrectOption
                          ? 'text-emerald-950'
                          : style.text
                      }`}
                    >
                      {optionText}
                    </p>
                  </div>

                  {/* Child Selection Indicator (before reveal) */}
                  {!isRevealed && isSelectedByChild && (
                    <span className="shrink-0 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-black text-white shadow">
                      Đang chọn
                    </span>
                  )}

                  {/* Green Checkmark when Answer is Revealed */}
                  {isRevealed && isCorrectOption && (
                    <div
                      data-testid={`correct-indicator-${key}`}
                      className="flex items-center gap-1 shrink-0 text-emerald-600"
                    >
                      {settings.starEffectEnabled && (
                        <span className="text-lg">⭐</span>
                      )}
                      <CheckCircle2 className="w-7 h-7 sm:w-9 sm:h-9 fill-emerald-100 stroke-[2.5]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </main>
      )}

      {/* 3. COMPACT CATECHIST CONTROL BAR AT BOTTOM */}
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
        />
      )}
    </div>
  );
};
