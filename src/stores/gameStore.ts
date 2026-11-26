import { create } from 'zustand';
import {
  AngelMoodState,
  GamePhase,
  GameSettings,
  GiftBoxStatus,
  GiftRewardItem,
  ModeSpecificProgress,
  OptionKey,
  PlayableQuestion,
  Question,
  QuizWithQuestions,
  SavedGameSession,
} from '@/types/quiz';
import { buildPlayableQuestions, createPlayableQuestion, fisherYatesShuffle } from '@/utils/shuffle';
import {
  buildMysteryTiles,
  completeMysteryTile,
  openMysteryTile,
} from '@/features/mystery-tiles/mysteryTilesEngine';
import { buildWheelSegments } from '@/features/lucky-wheel/luckyWheelEngine';
import { advanceSinaiStation, buildSinaiStations } from '@/features/mount-sinai/mountSinaiEngine';
import {
  DEFAULT_GIFT_REWARDS,
  pickSurpriseGiftReward,
  shouldAutoTriggerGift,
} from '@/features/surprise-gifts/surpriseGiftEngine';
import { SECRET_PICTURES } from '@/assets/illustrations';

const SETTINGS_STORAGE_KEY = 'little_faith_game_settings_v1';
const SESSION_STORAGE_KEY = 'little_faith_active_session_v1';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  gameMode: 'classic-quiz',
  liturgicalSeason: 'default',
  timePerQuestion: 20,
  autoStartTimer: true,
  shuffleQuestions: false,
  shuffleAnswers: false,
  playMode: 'catechist',
  teamAName: 'Đội Thiên Thần',
  teamBName: 'Đội Ngôi Sao',
  bgmEnabled: false,
  countdownSoundEnabled: true,
  revealSoundEnabled: true,
  wheelSoundEnabled: true,
  giftSoundEnabled: true,
  confettiEnabled: true,
  starEffectEnabled: true,
  transitionAnimationEnabled: true,
  shakeOnTimeoutEnabled: true,
  volume: 0.75,
  reduceMotion: false,
  theme: 'little-angel',
  angelMascot: {
    enabled: true,
    showDialogue: true,
    position: 'bottom-right',
    size: 'md',
    animationEnabled: true,
    frequency: 'always',
  },
  surpriseGift: {
    enabled: false,
    triggerMode: 'manual',
    soundEnabled: true,
    effectEnabled: true,
    rewards: DEFAULT_GIFT_REWARDS,
  },
  mysteryTiles: {
    tileCount: 9,
    allowRepeatQuestions: false,
    secretPictureEnabled: true,
    secretPictureUrl: SECRET_PICTURES[0].url,
    secretPictureTitle: SECRET_PICTURES[0].title,
    secretPictureDescription: SECRET_PICTURES[0].description,
  },
  luckyWheel: {
    subMode: 'question-number',
    removeAfterSpin: true,
    spinDurationMs: 8000,
    customTopics: ['Chúa Giêsu', 'Đức Mẹ', 'Kinh Thánh', 'Các Thánh', 'Bí tích', 'Thánh lễ'],
    customRewards: [
      '1 ngôi sao',
      '2 ngôi sao',
      '3 ngôi sao',
      'Câu hỏi thưởng',
      'Hộp quà bí mật',
      'Cả lớp cùng vỗ tay',
    ],
  },
  mountSinai: {
    stationCount: 10,
    wrongAnswerPolicy: 'stay',
    soundEnabled: true,
    showLabels: true,
  },
};

export function mergeWithDefaultSettings(partial?: Partial<GameSettings>): GameSettings {
  if (!partial) return { ...DEFAULT_GAME_SETTINGS };
  return {
    ...DEFAULT_GAME_SETTINGS,
    ...partial,
    angelMascot: {
      ...DEFAULT_GAME_SETTINGS.angelMascot,
      ...(partial.angelMascot || {}),
    },
    surpriseGift: {
      ...DEFAULT_GAME_SETTINGS.surpriseGift,
      ...(partial.surpriseGift || {}),
      rewards:
        partial.surpriseGift?.rewards && partial.surpriseGift.rewards.length > 0
          ? partial.surpriseGift.rewards
          : DEFAULT_GIFT_REWARDS,
    },
    mysteryTiles: {
      ...DEFAULT_GAME_SETTINGS.mysteryTiles,
      ...(partial.mysteryTiles || {}),
    },
    luckyWheel: {
      ...DEFAULT_GAME_SETTINGS.luckyWheel,
      ...(partial.luckyWheel || {}),
      spinDurationMs:
        typeof partial.luckyWheel?.spinDurationMs === 'number' &&
        partial.luckyWheel.spinDurationMs >= 5000
          ? partial.luckyWheel.spinDurationMs
          : DEFAULT_GAME_SETTINGS.luckyWheel.spinDurationMs,
    },
    mountSinai: {
      ...DEFAULT_GAME_SETTINGS.mountSinai,
      ...(partial.mountSinai || {}),
    },
  };
}

function loadPersistedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return mergeWithDefaultSettings();
    return mergeWithDefaultSettings(JSON.parse(raw));
  } catch {
    return mergeWithDefaultSettings();
  }
}

function savePersistedSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function saveSessionToStorage(session: SavedGameSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedSessionFromStorage(): SavedGameSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameSession;
    if (
      !parsed ||
      !parsed.quizId ||
      !Array.isArray(parsed.playableQuestions) ||
      parsed.playableQuestions.length === 0
    ) {
      return null;
    }
    parsed.settings = mergeWithDefaultSettings(parsed.settings);
    return parsed;
  } catch {
    return null;
  }
}

export function createInitialModeProgress(
  playableQuestions: PlayableQuestion[],
  settings: GameSettings
): ModeSpecificProgress {
  const tiles = settings.gameMode === 'mystery-tiles'
    ? buildMysteryTiles(playableQuestions.length, settings.mysteryTiles) : [];
  const wheelSegments = settings.gameMode === 'lucky-wheel'
    ? buildWheelSegments(playableQuestions, settings.luckyWheel) : [];
  const sinaiStations = settings.gameMode === 'mount-sinai'
    ? buildSinaiStations(settings.mountSinai.stationCount, playableQuestions.length) : [];

  return {
    tiles,
    activeTileId: null,
    secretPictureCompleted: false,

    wheelSegments,
    activeSegmentId: null,
    wheelRotationDeg: 0,
    isWheelSpinning: false,
    lastWheelRewardLabel: null,

    sinaiStations,
    currentStationIndex: 0,
    sinaiJourneyCompleted: false,

    activeQuestionModalOpen: false,

    claimedGiftIds: [],
    completedQuestionCount: 0,
  };
}

export interface ReplayOptions {
  keepOrder?: boolean;
  reshuffleQuestions?: boolean;
  reshuffleAnswers?: boolean;
}

interface GameStoreState {
  // Active Quiz Context
  quizId: string | null;
  quizTitle: string;
  quizCategory: string;
  rawQuestions: Question[];
  playableQuestions: PlayableQuestion[];

  // Current Question & State Machine
  currentIndex: number;
  phase: GamePhase;
  selectedOption: OptionKey | null;
  isTimeout: boolean;

  // Timer state
  remainingTime: number;
  isTimerRunning: boolean;

  // Optional 2-Team mode state
  teamAScore: number;
  teamBScore: number;
  activeTeam: 'A' | 'B' | null;

  // Settings
  settings: GameSettings;

  // Multi-mode progress state
  modeProgress: ModeSpecificProgress;

  // Angel Mascot state
  angelMood: AngelMoodState;
  angelCustomMessage: string | null;
  setAngelMood: (mood: AngelMoodState, customMessage?: string | null) => void;

  // Surprise Gift Box state
  giftBoxOpen: boolean;
  giftBoxStatus: GiftBoxStatus;
  activeGiftId: string | null;
  currentGiftReward: GiftRewardItem | null;
  giftBonusQuestion: PlayableQuestion | null;
  giftBonusSelectedOption: OptionKey | null;
  giftBonusAnswerRevealed: boolean;

  // Core Actions
  updateSettings: (partial: Partial<GameSettings>) => void;
  startGame: (quiz: QuizWithQuestions, customSettings?: Partial<GameSettings>) => void;
  restoreSession: (session: SavedGameSession, rawQuestions?: Question[]) => void;
  clearSavedSession: () => void;

  // Question & Answer Interactions
  selectOption: (option: OptionKey) => void;
  clearSelectedOption: () => void;
  /**
   * Explicitly reveals the correct answer.
   * ONLY called by catechist action — NEVER called automatically by timer expiration!
   */
  revealAnswer: () => void;
  hideAnswer: () => void;

  // Navigation
  nextQuestion: () => void;
  prevQuestion: () => void;
  goToQuestion: (index: number) => void;
  finishGame: () => void;
  exitGame: () => void;
  replayGame: (options?: ReplayOptions) => void;

  // Timer Controls
  startTimer: () => void;
  pauseTimer: () => void;
  toggleTimer: () => void;
  resetTimer: () => void;
  /**
   * Advances timer by 1 second.
   * When timer reaches 0, marks isTimeout=true and stops timer,
   * WITHOUT revealing the correct answer (Rule #1 & #2).
   */
  tickTimer: () => { justTimedOut: boolean; remaining: number };

  // Two-team optional controls
  setActiveTeam: (team: 'A' | 'B' | null) => void;
  adjustTeamScore: (team: 'A' | 'B', delta: number) => void;

  // Mode 1: Mystery Tiles Actions
  openTile: (tileId: string) => void;
  returnToTileBoard: () => void;
  revealFullSecretPicture: () => void;

  // Mode 2: Lucky Wheel Actions
  setWheelSpinning: (spinning: boolean, nextRotationDeg?: number) => void;
  completeWheelSpin: (segmentId: string) => void;
  returnToWheel: () => void;

  // Mode 3: Mount Sinai Actions
  openSinaiStation: (stationIndex?: number) => void;
  resolveSinaiQuestion: (outcome: 'correct' | 'learn_and_advance' | 'retry') => void;
  stepSinaiCharacter: (direction: 'forward' | 'backward') => void;
  resetSinaiJourney: () => void;

  // Feature 6: Surprise Gift Box Actions
  openGiftBox: (triggerId?: string) => void;
  unlockGiftLid: () => void;
  claimGiftReward: () => void;
  selectGiftBonusOption: (option: OptionKey) => void;
  revealGiftBonusAnswer: () => void;
  closeGiftBox: () => void;
}

function persistCurrentState(state: GameStoreState): void {
  if (!state.quizId || state.phase === 'idle' || state.playableQuestions.length === 0) {
    saveSessionToStorage(null);
    return;
  }

  const snapshot: SavedGameSession = {
    quizId: state.quizId,
    quizTitle: state.quizTitle,
    quizCategory: state.quizCategory,
    playableQuestions: state.playableQuestions,
    currentIndex: state.currentIndex,
    phase: state.phase,
    selectedOption: state.selectedOption,
    isTimeout: state.isTimeout,
    remainingTime: state.remainingTime,
    isTimerRunning: state.isTimerRunning,
    settings: state.settings,
    teamAScore: state.teamAScore,
    teamBScore: state.teamBScore,
    activeTeam: state.activeTeam,
    modeProgress: state.modeProgress,
    savedAt: new Date().toISOString(),
  };
  saveSessionToStorage(snapshot);
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  quizId: null,
  quizTitle: '',
  quizCategory: '',
  rawQuestions: [],
  playableQuestions: [],

  currentIndex: 0,
  phase: 'idle',
  selectedOption: null,
  isTimeout: false,

  remainingTime: 20,
  isTimerRunning: false,

  teamAScore: 0,
  teamBScore: 0,
  activeTeam: 'A',

  settings: loadPersistedSettings(),

  modeProgress: createInitialModeProgress([], loadPersistedSettings()),

  angelMood: 'welcome',
  angelCustomMessage: null,

  giftBoxOpen: false,
  giftBoxStatus: 'closed',
  activeGiftId: null,
  currentGiftReward: null,
  giftBonusQuestion: null,
  giftBonusSelectedOption: null,
  giftBonusAnswerRevealed: false,

  setAngelMood: (mood, customMessage = null) => {
    set({ angelMood: mood, angelCustomMessage: customMessage });
  },

  updateSettings: (partial) => {
    const nextSettings = mergeWithDefaultSettings({
      ...get().settings,
      ...partial,
    });
    savePersistedSettings(nextSettings);
    set({ settings: nextSettings });
    persistCurrentState(get());
  },

  startGame: (quiz, customSettings) => {
    const mergedSettings = mergeWithDefaultSettings({
      ...get().settings,
      ...(customSettings || {}),
    });
    savePersistedSettings(mergedSettings);

    if (!quiz.questions || quiz.questions.length === 0) {
      set({
        quizId: quiz.id,
        quizTitle: quiz.title,
        quizCategory: quiz.category,
        rawQuestions: [],
        playableQuestions: [],
        currentIndex: 0,
        phase: 'idle',
        selectedOption: null,
        isTimeout: false,
        remainingTime: mergedSettings.timePerQuestion,
        isTimerRunning: false,
        settings: mergedSettings,
        modeProgress: createInitialModeProgress([], mergedSettings),
        angelMood: 'welcome',
        angelCustomMessage: null,
        giftBoxOpen: false,
        giftBoxStatus: 'closed',
      });
      return;
    }

    const enrichedQuestions = quiz.questions.map((q) => ({
      ...q,
      category: q.category || quiz.category,
    }));

    const playable = buildPlayableQuestions(enrichedQuestions, {
      shuffleQuestions: mergedSettings.shuffleQuestions,
      shuffleAnswers: mergedSettings.shuffleAnswers,
    });

    const hasTimer = mergedSettings.timePerQuestion > 0;
    const isClassic = mergedSettings.gameMode === 'classic-quiz';
    const initialModeProgress = createInitialModeProgress(playable, mergedSettings);

    set({
      quizId: quiz.id,
      quizTitle: quiz.title,
      quizCategory: quiz.category,
      rawQuestions: enrichedQuestions,
      playableQuestions: playable,
      currentIndex: 0,
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      remainingTime: mergedSettings.timePerQuestion,
      // For board/wheel/map modes, timer starts when a specific question is opened!
      isTimerRunning: isClassic && hasTimer && mergedSettings.autoStartTimer,
      teamAScore: 0,
      teamBScore: 0,
      activeTeam: 'A',
      settings: mergedSettings,
      modeProgress: initialModeProgress,
      angelMood: 'welcome',
      angelCustomMessage: null,
      giftBoxOpen: false,
      giftBoxStatus: 'closed',
      activeGiftId: null,
      currentGiftReward: null,
      giftBonusQuestion: null,
      giftBonusSelectedOption: null,
      giftBonusAnswerRevealed: false,
    });

    persistCurrentState(get());
  },

  restoreSession: (session, rawQuestions = []) => {
    const mergedSettings = mergeWithDefaultSettings(session.settings);
    savePersistedSettings(mergedSettings);
    const fallbackProgress = createInitialModeProgress(session.playableQuestions, mergedSettings);
    const restoredProgress: ModeSpecificProgress = session.modeProgress
      ? {
          ...fallbackProgress,
          ...session.modeProgress,
          isWheelSpinning: false,
        }
      : fallbackProgress;

    set({
      quizId: session.quizId,
      quizTitle: session.quizTitle,
      quizCategory: session.quizCategory,
      rawQuestions,
      playableQuestions: session.playableQuestions,
      currentIndex: Math.min(
        Math.max(0, session.currentIndex),
        Math.max(0, session.playableQuestions.length - 1)
      ),
      phase: session.phase,
      selectedOption: session.selectedOption,
      isTimeout: session.isTimeout,
      remainingTime: session.remainingTime,
      // Pause timer upon reload so catechist is ready before countdown resumes
      isTimerRunning: false,
      settings: mergedSettings,
      teamAScore: session.teamAScore ?? 0,
      teamBScore: session.teamBScore ?? 0,
      activeTeam: session.activeTeam ?? 'A',
      modeProgress: restoredProgress,
      angelMood: 'welcome',
      angelCustomMessage: 'Chào mừng thầy cô và các em quay trở lại hành trình đang dang dở!',
    });
    persistCurrentState(get());
  },

  clearSavedSession: () => {
    saveSessionToStorage(null);
  },

  selectOption: (option) => {
    const { phase, selectedOption } = get();
    // Do not change selection if answer is already revealed or game is not in question state
    if (phase !== 'displaying_question' && phase !== 'waiting_for_answer') {
      return;
    }

    // Toggle off if clicking the same option
    if (selectedOption === option) {
      set({
        selectedOption: null,
        phase: 'displaying_question',
        angelMood: 'waiting',
        angelCustomMessage: null,
      });
    } else {
      // Mark child's chosen option WITHOUT revealing the correct answer!
      set({
        selectedOption: option,
        phase: 'waiting_for_answer',
        angelMood: 'thinking',
        angelCustomMessage: null,
      });
    }
    persistCurrentState(get());
  },

  clearSelectedOption: () => {
    const { phase } = get();
    if (phase === 'waiting_for_answer' || phase === 'displaying_question') {
      set({
        selectedOption: null,
        phase: 'displaying_question',
        angelMood: 'waiting',
        angelCustomMessage: null,
      });
      persistCurrentState(get());
    }
  },

  revealAnswer: () => {
    const {
      phase,
      playableQuestions,
      currentIndex,
      selectedOption,
      settings,
      activeTeam,
      teamAScore,
      teamBScore,
    } = get();

    if (
      phase === 'idle' ||
      phase === 'completed' ||
      phase === 'answer_revealed' ||
      playableQuestions.length === 0
    ) {
      return;
    }

    const currentQ = playableQuestions[currentIndex];
    let nextTeamAScore = teamAScore;
    let nextTeamBScore = teamBScore;
    const isCorrectSelection =
      !selectedOption || (currentQ && selectedOption === currentQ.correctDisplayKey);

    // If in two-teams mode and a child's selection matches the correct answer, award points
    if (
      settings.playMode === 'two-teams' &&
      selectedOption &&
      currentQ &&
      selectedOption === currentQ.correctDisplayKey
    ) {
      const pts = currentQ.points || 10;
      if (activeTeam === 'A') nextTeamAScore += pts;
      if (activeTeam === 'B') nextTeamBScore += pts;
    }

    set({
      phase: 'answer_revealed',
      isTimerRunning: false,
      teamAScore: nextTeamAScore,
      teamBScore: nextTeamBScore,
      angelMood: isCorrectSelection ? 'celebrating' : 'encouraging',
      angelCustomMessage: null,
    });
    persistCurrentState(get());
  },

  hideAnswer: () => {
    const { phase, selectedOption } = get();
    if (phase !== 'answer_revealed') return;

    set({
      phase: selectedOption ? 'waiting_for_answer' : 'displaying_question',
      angelMood: selectedOption ? 'thinking' : 'waiting',
    });
    persistCurrentState(get());
  },

  nextQuestion: () => {
    const { currentIndex, playableQuestions, settings, activeTeam, modeProgress } = get();
    if (playableQuestions.length === 0) return;

    const nextCompletedCount = modeProgress.completedQuestionCount + 1;
    const updatedProgress: ModeSpecificProgress = {
      ...modeProgress,
      completedQuestionCount: nextCompletedCount,
    };

    if (currentIndex + 1 >= playableQuestions.length) {
      set({
        phase: 'completed',
        isTimerRunning: false,
        selectedOption: null,
        isTimeout: false,
        modeProgress: updatedProgress,
        angelMood: 'goodbye',
        angelCustomMessage: null,
      });
      if (shouldAutoTriggerGift(settings.surpriseGift, nextCompletedCount, false, true)) {
        get().openGiftBox(`end-of-game-${nextCompletedCount}`);
      }
      persistCurrentState(get());
      return;
    }

    const hasTimer = settings.timePerQuestion > 0;
    const nextTeam =
      settings.playMode === 'two-teams' ? (activeTeam === 'A' ? 'B' : 'A') : activeTeam;

    // Strictly reset all previous question states so next question never leaks answer!
    set({
      currentIndex: currentIndex + 1,
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      remainingTime: settings.timePerQuestion,
      isTimerRunning: hasTimer && settings.autoStartTimer,
      activeTeam: nextTeam,
      modeProgress: updatedProgress,
      angelMood: 'waiting',
      angelCustomMessage: null,
    });

    if (shouldAutoTriggerGift(settings.surpriseGift, nextCompletedCount, false, false)) {
      get().openGiftBox(`auto-q-${nextCompletedCount}`);
    }

    persistCurrentState(get());
  },

  prevQuestion: () => {
    const { currentIndex, playableQuestions, settings } = get();
    if (playableQuestions.length === 0 || currentIndex <= 0) return;

    const hasTimer = settings.timePerQuestion > 0;
    set({
      currentIndex: currentIndex - 1,
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      remainingTime: settings.timePerQuestion,
      isTimerRunning: hasTimer && settings.autoStartTimer,
      angelMood: 'waiting',
      angelCustomMessage: null,
    });
    persistCurrentState(get());
  },

  goToQuestion: (index) => {
    const { playableQuestions, settings } = get();
    if (index < 0 || index >= playableQuestions.length) return;

    const hasTimer = settings.timePerQuestion > 0;
    set({
      currentIndex: index,
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      remainingTime: settings.timePerQuestion,
      isTimerRunning: hasTimer && settings.autoStartTimer,
      angelMood: 'waiting',
      angelCustomMessage: null,
    });
    persistCurrentState(get());
  },

  finishGame: () => {
    const { settings, modeProgress } = get();
    set({
      phase: 'completed',
      isTimerRunning: false,
      angelMood: 'goodbye',
      angelCustomMessage: null,
      modeProgress: {
        ...modeProgress,
        activeQuestionModalOpen: false,
      },
    });
    if (
      shouldAutoTriggerGift(
        settings.surpriseGift,
        Math.max(1, modeProgress.completedQuestionCount),
        false,
        true
      )
    ) {
      get().openGiftBox('end-of-game-finish');
    }
    persistCurrentState(get());
  },

  exitGame: () => {
    saveSessionToStorage(null);
    set({
      quizId: null,
      quizTitle: '',
      quizCategory: '',
      rawQuestions: [],
      playableQuestions: [],
      currentIndex: 0,
      phase: 'idle',
      selectedOption: null,
      isTimeout: false,
      isTimerRunning: false,
      giftBoxOpen: false,
      giftBoxStatus: 'closed',
    });
  },

  replayGame: (options) => {
    const { rawQuestions, playableQuestions, settings } = get();
    const hasTimer = settings.timePerQuestion > 0;
    const isClassic = settings.gameMode === 'classic-quiz';

    let nextPlayable: PlayableQuestion[] = [];

    if (options?.keepOrder) {
      nextPlayable = playableQuestions.map((pq) => ({
        ...pq,
        id: `${pq.originalQuestionId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      }));
    } else if (rawQuestions.length > 0) {
      const doShuffleQ = options?.reshuffleQuestions ?? settings.shuffleQuestions;
      const doShuffleA = options?.reshuffleAnswers ?? settings.shuffleAnswers;
      nextPlayable = buildPlayableQuestions(rawQuestions, {
        shuffleQuestions: doShuffleQ,
        shuffleAnswers: doShuffleA,
      });
    } else {
      let baseList = [...playableQuestions];
      if (options?.reshuffleQuestions) {
        baseList = fisherYatesShuffle(baseList);
      }
      nextPlayable = baseList.map((pq) => {
        if (!options?.reshuffleAnswers) {
          return { ...pq, id: `${pq.originalQuestionId}-${Date.now()}` };
        }
        const syntheticQuestion: Question = {
          id: pq.originalQuestionId,
          quizId: get().quizId || '',
          orderIndex: 0,
          content: pq.content,
          imageUrl: pq.imageUrl,
          optionA: pq.options.A,
          optionB: pq.options.B,
          optionC: pq.options.C,
          optionD: pq.options.D,
          correctAnswer: pq.correctDisplayKey,
          explanation: pq.explanation,
          bibleVerse: pq.bibleVerse,
          difficulty: pq.difficulty,
          points: pq.points,
          category: pq.category,
          createdAt: '',
          updatedAt: '',
        };
        return createPlayableQuestion(syntheticQuestion, true);
      });
    }

    const nextModeProgress = createInitialModeProgress(nextPlayable, settings);

    set({
      playableQuestions: nextPlayable,
      currentIndex: 0,
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      remainingTime: settings.timePerQuestion,
      isTimerRunning: isClassic && hasTimer && settings.autoStartTimer,
      teamAScore: 0,
      teamBScore: 0,
      activeTeam: 'A',
      modeProgress: nextModeProgress,
      angelMood: 'welcome',
      angelCustomMessage: null,
      giftBoxOpen: false,
      giftBoxStatus: 'closed',
      activeGiftId: null,
      currentGiftReward: null,
    });
    persistCurrentState(get());
  },

  startTimer: () => {
    const { settings, remainingTime, phase } = get();
    if (settings.timePerQuestion <= 0) return;
    if (phase === 'answer_revealed' || phase === 'completed' || phase === 'idle') return;

    if (remainingTime <= 0) {
      set({
        remainingTime: settings.timePerQuestion,
        isTimeout: false,
        isTimerRunning: true,
      });
    } else {
      set({ isTimerRunning: true });
    }
    persistCurrentState(get());
  },

  pauseTimer: () => {
    set({ isTimerRunning: false });
    persistCurrentState(get());
  },

  toggleTimer: () => {
    const { isTimerRunning } = get();
    if (isTimerRunning) {
      get().pauseTimer();
    } else {
      get().startTimer();
    }
  },

  resetTimer: () => {
    const { settings } = get();
    if (settings.timePerQuestion <= 0) return;
    set({
      remainingTime: settings.timePerQuestion,
      isTimeout: false,
      isTimerRunning: false,
    });
    persistCurrentState(get());
  },

  tickTimer: () => {
    const { isTimerRunning, remainingTime, settings, phase } = get();
    if (
      !isTimerRunning ||
      settings.timePerQuestion <= 0 ||
      phase === 'answer_revealed' ||
      phase === 'completed' ||
      phase === 'idle'
    ) {
      return { justTimedOut: false, remaining: remainingTime };
    }

    if (remainingTime <= 1) {
      // IMPORTANT RULE #2: Timeout NEVER reveals the answer automatically!
      set({
        remainingTime: 0,
        isTimerRunning: false,
        isTimeout: true,
        angelMood: 'encouraging',
        angelCustomMessage: 'Hết giờ suy nghĩ rồi! Thầy cô hãy lắng nghe câu trả lời của các em nhé!',
      });
      persistCurrentState(get());
      return { justTimedOut: true, remaining: 0 };
    }

    const nextRemaining = remainingTime - 1;
    set({ remainingTime: nextRemaining });
    return { justTimedOut: false, remaining: nextRemaining };
  },

  setActiveTeam: (team) => {
    set({ activeTeam: team });
    persistCurrentState(get());
  },

  adjustTeamScore: (team, delta) => {
    const { teamAScore, teamBScore } = get();
    if (team === 'A') {
      set({ teamAScore: Math.max(0, teamAScore + delta) });
    } else {
      set({ teamBScore: Math.max(0, teamBScore + delta) });
    }
    persistCurrentState(get());
  },

  // ============================================================================
  // MODE 1: MYSTERY TILES (LẬT Ô BÍ MẬT)
  // ============================================================================
  openTile: (tileId) => {
    const { modeProgress, playableQuestions, settings } = get();
    const { updatedTiles, openedTile } = openMysteryTile(modeProgress.tiles, tileId);
    if (!openedTile || openedTile.questionIndex === null) return;
    if (openedTile.questionIndex < 0 || openedTile.questionIndex >= playableQuestions.length) {
      return;
    }

    const hasTimer = settings.timePerQuestion > 0;
    set({
      currentIndex: openedTile.questionIndex,
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      remainingTime: settings.timePerQuestion,
      isTimerRunning: hasTimer && settings.autoStartTimer,
      angelMood: 'waiting',
      angelCustomMessage: `Ô cửa số ${openedTile.tileNumber} đã mở! Em nào xung phong trả lời nào?`,
      modeProgress: {
        ...modeProgress,
        tiles: updatedTiles,
        activeTileId: tileId,
        activeQuestionModalOpen: true,
      },
    });
    persistCurrentState(get());
  },

  returnToTileBoard: () => {
    const { modeProgress, settings, activeTeam } = get();
    const activeId = modeProgress.activeTileId;
    const updatedTiles = activeId
      ? completeMysteryTile(modeProgress.tiles, activeId)
      : modeProgress.tiles;

    const validTiles = updatedTiles.filter((t) => t.questionIndex !== null);
    const allCompleted =
      validTiles.length > 0 && validTiles.every((t) => t.status === 'completed');
    const nextCompletedCount = modeProgress.completedQuestionCount + (activeId ? 1 : 0);
    const nextTeam =
      settings.playMode === 'two-teams' ? (activeTeam === 'A' ? 'B' : 'A') : activeTeam;

    set({
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      isTimerRunning: false,
      activeTeam: nextTeam,
      angelMood: allCompleted ? 'celebrating' : 'cheering',
      angelCustomMessage: allCompleted
        ? 'Tuyệt vời! Tất cả các ô cửa bí mật đã được mở hoàn tất!'
        : 'Giỏi lắm! Các em hãy chọn ô cửa bí mật tiếp theo nhé!',
      modeProgress: {
        ...modeProgress,
        tiles: updatedTiles,
        activeTileId: null,
        activeQuestionModalOpen: false,
        secretPictureCompleted: allCompleted || modeProgress.secretPictureCompleted,
        completedQuestionCount: nextCompletedCount,
      },
    });

    if (shouldAutoTriggerGift(settings.surpriseGift, nextCompletedCount, false, allCompleted)) {
      get().openGiftBox(`tile-${nextCompletedCount}`);
    }
    persistCurrentState(get());
  },

  revealFullSecretPicture: () => {
    const { modeProgress } = get();
    set({
      angelMood: 'celebrating',
      angelCustomMessage: 'Bức tranh bí mật đã hiện ra trọn vẹn rồi! Đẹp quá phải không các em!',
      modeProgress: {
        ...modeProgress,
        secretPictureCompleted: true,
      },
    });
    persistCurrentState(get());
  },

  // ============================================================================
  // MODE 2: LUCKY WHEEL (VÒNG QUAY MAY MẮN)
  // ============================================================================
  setWheelSpinning: (spinning, nextRotationDeg) => {
    const { modeProgress } = get();
    set({
      angelMood: spinning ? 'cheering' : modeProgress.activeQuestionModalOpen ? 'waiting' : 'cheering',
      angelCustomMessage: spinning ? 'Vòng quay đang quay... Hồi hộp quá các em ơi!' : null,
      modeProgress: {
        ...modeProgress,
        isWheelSpinning: spinning,
        wheelRotationDeg:
          typeof nextRotationDeg === 'number' ? nextRotationDeg : modeProgress.wheelRotationDeg,
      },
    });
    persistCurrentState(get());
  },

  completeWheelSpin: (segmentId) => {
    const { modeProgress, playableQuestions, settings } = get();
    const segment = modeProgress.wheelSegments.find((s) => s.id === segmentId);
    if (!segment) return;

    // Determine which question to open:
    // 1. If segment has a specific questionIndex (Mode A), open that question.
    // 2. If Mode B (topic), pick an uncompleted question matching topic (or any uncompleted question).
    // 3. If Mode C (reward):
    //    - If "Hộp quà bí mật", open the Surprise Gift Box!
    //    - Otherwise show the reward banner and let catechist optionally open a question.
    let targetQuestionIndex = segment.questionIndex;

    if (settings.luckyWheel.subMode === 'topic') {
      const matchingIndex = playableQuestions.findIndex(
        (q, idx) =>
          (q.category || '').toLowerCase().includes((segment.topicCategory || '').toLowerCase()) &&
          idx >= 0
      );
      targetQuestionIndex =
        matchingIndex >= 0
          ? matchingIndex
          : Math.floor(Math.random() * Math.max(1, playableQuestions.length));
    } else if (settings.luckyWheel.subMode === 'reward') {
      if (segment.label.toLowerCase().includes('hộp quà')) {
        const updatedSegments = modeProgress.wheelSegments.map((s) =>
          s.id === segmentId && settings.luckyWheel.removeAfterSpin
            ? { ...s, completed: true }
            : s
        );
        set({
          modeProgress: {
            ...modeProgress,
            isWheelSpinning: false,
            activeSegmentId: segmentId,
            wheelSegments: updatedSegments,
            lastWheelRewardLabel: segment.label,
          },
        });
        get().openGiftBox(`wheel-gift-${Date.now()}`);
        persistCurrentState(get());
        return;
      }
      // If "Câu hỏi thưởng", open a question; otherwise celebrate the reward directly on the wheel view
      if (segment.label.toLowerCase().includes('câu hỏi')) {
        targetQuestionIndex = Math.floor(Math.random() * Math.max(1, playableQuestions.length));
      } else {
        targetQuestionIndex = null;
      }
    }

    if (targetQuestionIndex !== null && targetQuestionIndex < playableQuestions.length) {
      const hasTimer = settings.timePerQuestion > 0;
      set({
        currentIndex: targetQuestionIndex,
        phase: 'displaying_question',
        selectedOption: null,
        isTimeout: false,
        remainingTime: settings.timePerQuestion,
        isTimerRunning: hasTimer && settings.autoStartTimer,
        angelMood: 'waiting',
        angelCustomMessage: `Vòng quay đã dừng tại "${segment.label}"! Cùng trả lời câu hỏi nào!`,
        modeProgress: {
          ...modeProgress,
          isWheelSpinning: false,
          activeSegmentId: segmentId,
          activeQuestionModalOpen: true,
          lastWheelRewardLabel: segment.label,
        },
      });
    } else {
      const updatedSegments = modeProgress.wheelSegments.map((s) =>
        s.id === segmentId && settings.luckyWheel.removeAfterSpin ? { ...s, completed: true } : s
      );
      set({
        angelMood: 'celebrating',
        angelCustomMessage: `Chúc mừng các em nhận được: "${segment.label}"!`,
        modeProgress: {
          ...modeProgress,
          isWheelSpinning: false,
          activeSegmentId: segmentId,
          wheelSegments: updatedSegments,
          activeQuestionModalOpen: false,
          lastWheelRewardLabel: segment.label,
        },
      });
    }
    persistCurrentState(get());
  },

  returnToWheel: () => {
    const { modeProgress, settings, activeTeam } = get();
    const activeSegId = modeProgress.activeSegmentId;
    const updatedSegments = modeProgress.wheelSegments.map((s) =>
      s.id === activeSegId && settings.luckyWheel.removeAfterSpin ? { ...s, completed: true } : s
    );
    const nextCompletedCount = modeProgress.completedQuestionCount + 1;
    const nextTeam =
      settings.playMode === 'two-teams' ? (activeTeam === 'A' ? 'B' : 'A') : activeTeam;

    set({
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      isTimerRunning: false,
      activeTeam: nextTeam,
      angelMood: 'cheering',
      angelCustomMessage: 'Tuyệt lắm! Hãy nhấn QUAY NGAY cho lượt tiếp theo nhé!',
      modeProgress: {
        ...modeProgress,
        wheelSegments: updatedSegments,
        activeSegmentId: null,
        activeQuestionModalOpen: false,
        completedQuestionCount: nextCompletedCount,
      },
    });

    if (shouldAutoTriggerGift(settings.surpriseGift, nextCompletedCount, false, false)) {
      get().openGiftBox(`wheel-q-${nextCompletedCount}`);
    }
    persistCurrentState(get());
  },

  // ============================================================================
  // MODE 3: MOUNT SINAI ADVENTURE (HÀNH TRÌNH LÊN NÚI SINAI)
  // ============================================================================
  openSinaiStation: (stationIndex) => {
    const { modeProgress, playableQuestions, settings } = get();
    const targetIdx =
      typeof stationIndex === 'number' ? stationIndex : modeProgress.currentStationIndex;
    const station = modeProgress.sinaiStations[targetIdx];
    if (!station) return;

    const qIdx = Math.min(
      Math.max(0, station.questionIndex),
      Math.max(0, playableQuestions.length - 1)
    );
    const hasTimer = settings.timePerQuestion > 0;

    set({
      currentIndex: qIdx,
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      remainingTime: settings.timePerQuestion,
      isTimerRunning: hasTimer && settings.autoStartTimer,
      angelMood: 'waiting',
      angelCustomMessage: `Chặng ${station.stationNumber}: ${station.title}. Các em hãy suy nghĩ thật kỹ nhé!`,
      modeProgress: {
        ...modeProgress,
        currentStationIndex: targetIdx,
        activeQuestionModalOpen: true,
      },
    });
    persistCurrentState(get());
  },

  resolveSinaiQuestion: (outcome) => {
    const { modeProgress, settings, activeTeam } = get();
    const currentStation = modeProgress.sinaiStations[modeProgress.currentStationIndex];
    const isCorrectOrAdvance = outcome === 'correct' || outcome === 'learn_and_advance';

    const { stations, nextStationIndex, isJourneyCompleted } = advanceSinaiStation(
      modeProgress.sinaiStations,
      modeProgress.currentStationIndex,
      isCorrectOrAdvance,
      outcome === 'learn_and_advance' ? 'learn_and_advance' : settings.mountSinai.wrongAnswerPolicy
    );

    const nextCompletedCount =
      modeProgress.completedQuestionCount + (isCorrectOrAdvance ? 1 : 0);
    const nextTeam =
      settings.playMode === 'two-teams' ? (activeTeam === 'A' ? 'B' : 'A') : activeTeam;

    const reachedSpecialMilestone =
      isCorrectOrAdvance && Boolean(currentStation?.isSpecialMilestone);

    set({
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      isTimerRunning: false,
      activeTeam: isCorrectOrAdvance ? nextTeam : activeTeam,
      angelMood: isJourneyCompleted
        ? 'celebrating'
        : isCorrectOrAdvance
          ? 'cheering'
          : 'encouraging',
      angelCustomMessage: isJourneyCompleted
        ? 'Chúc mừng các em đã chinh phục Đỉnh Núi Sinai!'
        : isCorrectOrAdvance
          ? 'Chính xác! Chúng ta cùng bước lên trạm tiếp theo trên Núi Sinai nào!'
          : 'Không sao đâu! Chúng mình có thể thử sức lại ở trạm này nhé!',
      modeProgress: {
        ...modeProgress,
        sinaiStations: stations,
        currentStationIndex: nextStationIndex,
        sinaiJourneyCompleted: isJourneyCompleted,
        activeQuestionModalOpen: false,
        completedQuestionCount: nextCompletedCount,
      },
    });

    if (
      shouldAutoTriggerGift(
        settings.surpriseGift,
        nextCompletedCount,
        reachedSpecialMilestone,
        isJourneyCompleted
      )
    ) {
      get().openGiftBox(`sinai-${nextCompletedCount}-${nextStationIndex}`);
    }
    persistCurrentState(get());
  },

  stepSinaiCharacter: (direction) => {
    const { modeProgress } = get();
    const total = modeProgress.sinaiStations.length;
    if (total === 0) return;

    const targetIdx =
      direction === 'forward'
        ? Math.min(total - 1, modeProgress.currentStationIndex + 1)
        : Math.max(0, modeProgress.currentStationIndex - 1);

    const updatedStations = modeProgress.sinaiStations.map((st, idx) => {
      if (idx < targetIdx) return { ...st, status: 'completed' as const };
      if (idx === targetIdx) return { ...st, status: 'current' as const };
      return { ...st, status: 'locked' as const };
    });

    set({
      modeProgress: {
        ...modeProgress,
        sinaiStations: updatedStations,
        currentStationIndex: targetIdx,
        sinaiJourneyCompleted: false,
        activeQuestionModalOpen: false,
      },
    });
    persistCurrentState(get());
  },

  resetSinaiJourney: () => {
    const { playableQuestions, settings, modeProgress } = get();
    const freshStations = buildSinaiStations(
      settings.mountSinai.stationCount,
      playableQuestions.length
    );
    set({
      angelMood: 'welcome',
      angelCustomMessage: 'Hành trình lên Núi Sinai đã được đặt lại từ chân núi!',
      modeProgress: {
        ...modeProgress,
        sinaiStations: freshStations,
        currentStationIndex: 0,
        sinaiJourneyCompleted: false,
        activeQuestionModalOpen: false,
      },
    });
    persistCurrentState(get());
  },

  // ============================================================================
  // FEATURE 6: SURPRISE GIFT BOX (HỘP QUÀ BẤT NGỜ)
  // ============================================================================
  openGiftBox: (triggerId) => {
    const { settings, modeProgress, playableQuestions } = get();
    const giftId = triggerId || `manual-gift-${Date.now()}`;
    if (modeProgress.claimedGiftIds.includes(giftId)) {
      return;
    }

    const chosenReward = pickSurpriseGiftReward(settings.surpriseGift.rewards);
    let bonusQ: PlayableQuestion | null = null;
    if (chosenReward.isBonusQuestion && playableQuestions.length > 0) {
      const randomIndex = Math.floor(Math.random() * playableQuestions.length);
      bonusQ = playableQuestions[randomIndex];
    }

    set({
      giftBoxOpen: true,
      giftBoxStatus: 'closed',
      activeGiftId: giftId,
      currentGiftReward: chosenReward,
      giftBonusQuestion: bonusQ,
      giftBonusSelectedOption: null,
      giftBonusAnswerRevealed: false,
      angelMood: 'celebrating',
      angelCustomMessage: 'Ồ! Một Hộp Quà Yêu Thương vừa xuất hiện! Cùng mở xem bên trong có gì nhé!',
    });
  },

  unlockGiftLid: () => {
    const { giftBoxStatus } = get();
    if (giftBoxStatus !== 'closed') return;
    set({
      giftBoxStatus: 'opened',
    });
  },

  claimGiftReward: () => {
    const { activeGiftId, modeProgress, giftBoxStatus } = get();
    if (giftBoxStatus === 'claimed') return;

    const updatedClaimed =
      activeGiftId && !modeProgress.claimedGiftIds.includes(activeGiftId)
        ? [...modeProgress.claimedGiftIds, activeGiftId]
        : modeProgress.claimedGiftIds;

    set({
      giftBoxStatus: 'claimed',
      modeProgress: {
        ...modeProgress,
        claimedGiftIds: updatedClaimed,
      },
    });
    persistCurrentState(get());
  },

  selectGiftBonusOption: (option) => {
    const { giftBonusAnswerRevealed, giftBonusSelectedOption } = get();
    if (giftBonusAnswerRevealed) return;
    set({
      giftBonusSelectedOption: giftBonusSelectedOption === option ? null : option,
    });
  },

  revealGiftBonusAnswer: () => {
    set({
      giftBonusAnswerRevealed: true,
    });
  },

  closeGiftBox: () => {
    const { activeGiftId, modeProgress, giftBoxStatus } = get();
    const updatedClaimed =
      activeGiftId &&
      giftBoxStatus !== 'closed' &&
      !modeProgress.claimedGiftIds.includes(activeGiftId)
        ? [...modeProgress.claimedGiftIds, activeGiftId]
        : modeProgress.claimedGiftIds;

    set({
      giftBoxOpen: false,
      giftBoxStatus: 'closed',
      activeGiftId: null,
      modeProgress: {
        ...modeProgress,
        claimedGiftIds: updatedClaimed,
      },
    });
    persistCurrentState(get());
  },
}));
