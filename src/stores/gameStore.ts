import { create } from 'zustand';
import {
  GamePhase,
  GameSettings,
  OptionKey,
  PlayableQuestion,
  Question,
  QuizWithQuestions,
  SavedGameSession,
} from '@/types/quiz';
import { buildPlayableQuestions, createPlayableQuestion, fisherYatesShuffle } from '@/utils/shuffle';

const SETTINGS_STORAGE_KEY = 'little_faith_game_settings_v1';
const SESSION_STORAGE_KEY = 'little_faith_active_session_v1';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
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
  confettiEnabled: true,
  starEffectEnabled: true,
  transitionAnimationEnabled: true,
  shakeOnTimeoutEnabled: true,
  volume: 0.75,
  reduceMotion: false,
  theme: 'little-angel',
};

function loadPersistedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_GAME_SETTINGS;
    return { ...DEFAULT_GAME_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_GAME_SETTINGS;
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
    return parsed;
  } catch {
    return null;
  }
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

  // Actions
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

  updateSettings: (partial) => {
    const nextSettings = { ...get().settings, ...partial };
    savePersistedSettings(nextSettings);
    set({ settings: nextSettings });
    persistCurrentState(get());
  },

  startGame: (quiz, customSettings) => {
    const mergedSettings: GameSettings = {
      ...get().settings,
      ...(customSettings || {}),
    };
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
      });
      return;
    }

    const playable = buildPlayableQuestions(quiz.questions, {
      shuffleQuestions: mergedSettings.shuffleQuestions,
      shuffleAnswers: mergedSettings.shuffleAnswers,
    });

    const hasTimer = mergedSettings.timePerQuestion > 0;

    set({
      quizId: quiz.id,
      quizTitle: quiz.title,
      quizCategory: quiz.category,
      rawQuestions: [...quiz.questions],
      playableQuestions: playable,
      currentIndex: 0,
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      remainingTime: mergedSettings.timePerQuestion,
      isTimerRunning: hasTimer && mergedSettings.autoStartTimer,
      teamAScore: 0,
      teamBScore: 0,
      activeTeam: 'A',
      settings: mergedSettings,
    });

    persistCurrentState(get());
  },

  restoreSession: (session, rawQuestions = []) => {
    savePersistedSettings(session.settings);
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
      settings: session.settings,
      teamAScore: session.teamAScore ?? 0,
      teamBScore: session.teamBScore ?? 0,
      activeTeam: session.activeTeam ?? 'A',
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
      });
    } else {
      // Mark child's chosen option WITHOUT revealing the correct answer!
      set({
        selectedOption: option,
        phase: 'waiting_for_answer',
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
    });
    persistCurrentState(get());
  },

  hideAnswer: () => {
    const { phase, selectedOption } = get();
    if (phase !== 'answer_revealed') return;

    set({
      phase: selectedOption ? 'waiting_for_answer' : 'displaying_question',
    });
    persistCurrentState(get());
  },

  nextQuestion: () => {
    const { currentIndex, playableQuestions, settings, activeTeam } = get();
    if (playableQuestions.length === 0) return;

    if (currentIndex + 1 >= playableQuestions.length) {
      set({
        phase: 'completed',
        isTimerRunning: false,
        selectedOption: null,
        isTimeout: false,
      });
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
    });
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
    });
    persistCurrentState(get());
  },

  finishGame: () => {
    set({
      phase: 'completed',
      isTimerRunning: false,
    });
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
    });
  },

  replayGame: (options) => {
    const { rawQuestions, playableQuestions, settings } = get();
    const hasTimer = settings.timePerQuestion > 0;

    let nextPlayable: PlayableQuestion[] = [];

    if (options?.keepOrder) {
      // Keep the exact current question & option order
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
      // Reconstruct from playableQuestions if rawQuestions weren't loaded (e.g. after session restore)
      let baseList = [...playableQuestions];
      if (options?.reshuffleQuestions) {
        baseList = fisherYatesShuffle(baseList);
      }
      nextPlayable = baseList.map((pq) => {
        if (!options?.reshuffleAnswers) {
          return { ...pq, id: `${pq.originalQuestionId}-${Date.now()}` };
        }
        // Reconstruct pseudo-question to shuffle answers while preserving correct answer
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
          createdAt: '',
          updatedAt: '',
        };
        return createPlayableQuestion(syntheticQuestion, true);
      });
    }

    set({
      playableQuestions: nextPlayable,
      currentIndex: 0,
      phase: 'displaying_question',
      selectedOption: null,
      isTimeout: false,
      remainingTime: settings.timePerQuestion,
      isTimerRunning: hasTimer && settings.autoStartTimer,
      teamAScore: 0,
      teamBScore: 0,
      activeTeam: 'A',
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
      // Phase stays displaying_question or waiting_for_answer so catechist stays in full control.
      set({
        remainingTime: 0,
        isTimerRunning: false,
        isTimeout: true,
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
}));
