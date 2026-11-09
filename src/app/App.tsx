import React, { useEffect, useState } from 'react';
import {
  Quiz,
  QuizWithQuestions,
  SavedGameSession,
  AppThemeId,
} from '@/types/quiz';
import { useQuizStore } from '@/stores/quizStore';
import {
  useGameStore,
  loadSavedSessionFromStorage,
} from '@/stores/gameStore';
import { FaithBackgroundDecorations } from '@/components/FaithDecorations';
import { UserGuideModal } from '@/components/UserGuideModal';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { QuizEditorPage } from '@/features/question-editor/QuizEditorPage';
import { GameSetupModal } from '@/features/game-settings/GameSetupModal';
import { GamePresentationPage } from '@/features/game-player/GamePresentationPage';
import { DeleteConfirmModal } from '@/features/quiz-management/DeleteConfirmModal';
import { APP_THEMES } from '@/utils/themes';
import { audioManager } from '@/services/audioManager';

type ActiveScreen = 'dashboard' | 'editor' | 'presentation';

export const App: React.FC = () => {
  const {
    quizzes,
    categories,
    isLoading,
    searchQuery,
    selectedCategory,
    initialize,
    setSearchQuery,
    setSelectedCategory,
    getQuizWithQuestions,
    createQuiz,
    saveQuizWithQuestions,
    duplicateQuiz,
    deleteQuiz,
    addCustomCategory,
    restoreSamples,
  } = useQuizStore();

  const {
    settings,
    updateSettings,
    startGame,
    restoreSession,
    clearSavedSession,
  } = useGameStore();

  const [screen, setScreen] = useState<ActiveScreen>('dashboard');
  const [editingQuiz, setEditingQuiz] = useState<QuizWithQuestions | null>(null);
  const [setupQuiz, setSetupQuiz] = useState<QuizWithQuestions | null>(null);
  const [quizToDelete, setQuizToDelete] = useState<Quiz | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [savedSession, setSavedSession] = useState<SavedGameSession | null>(
    () => loadSavedSessionFromStorage()
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    initialize();
  }, [initialize]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleOpenCreateQuiz = () => {
    setEditingQuiz(null);
    setScreen('editor');
  };

  const handleOpenEditQuiz = async (quiz: Quiz) => {
    const full = await getQuizWithQuestions(quiz.id);
    if (full) {
      setEditingQuiz(full);
      setScreen('editor');
    }
  };

  const handleOpenPlaySetup = async (quiz: Quiz) => {
    const full = await getQuizWithQuestions(quiz.id);
    if (!full) return;
    if (full.questions.length === 0) {
      showToast('Bộ câu hỏi này chưa có câu hỏi nào. Hãy thêm câu hỏi trước khi chơi!');
      setEditingQuiz(full);
      setScreen('editor');
      return;
    }
    setSetupQuiz(full);
  };

  const handleDuplicateQuiz = async (quiz: Quiz) => {
    const duplicated = await duplicateQuiz(quiz.id);
    showToast(`Đã nhân bản thành "${duplicated.title}"`);
  };

  const handleConfirmDeleteQuiz = async () => {
    if (!quizToDelete) return;
    const deletedTitle = quizToDelete.title;
    await deleteQuiz(quizToDelete.id);
    if (savedSession?.quizId === quizToDelete.id) {
      clearSavedSession();
      setSavedSession(null);
    }
    setQuizToDelete(null);
    showToast(`Đã xóa bộ câu hỏi "${deletedTitle}"`);
  };

  const handleResumeSavedSession = async () => {
    if (!savedSession) return;
    audioManager.unlock();
    const full = await getQuizWithQuestions(savedSession.quizId);
    restoreSession(savedSession, full?.questions ?? []);
    setScreen('presentation');
  };

  const handleDiscardSavedSession = () => {
    clearSavedSession();
    setSavedSession(null);
  };

  const activeThemeConfig =
    APP_THEMES[settings.theme] || APP_THEMES['little-angel'];

  if (screen === 'presentation') {
    return (
      <>
        <FaithBackgroundDecorations compact />
        <GamePresentationPage
          onExitToDashboard={() => {
            setSavedSession(loadSavedSessionFromStorage());
            setScreen('dashboard');
          }}
          onChooseOtherQuiz={() => {
            setSavedSession(loadSavedSessionFromStorage());
            setScreen('dashboard');
          }}
        />
      </>
    );
  }

  return (
    <div
      className={`min-h-screen bg-gradient-to-br ${activeThemeConfig.bgGradient} ${
        settings.reduceMotion ? 'reduce-motion' : ''
      }`}
    >
      <FaithBackgroundDecorations />

      {/* Floating Notification Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-2xl border-2 border-emerald-400 bg-emerald-600 px-5 py-3 text-sm font-black text-white shadow-xl"
        >
          ✨ {toastMessage}
        </div>
      )}

      {screen === 'editor' ? (
        <QuizEditorPage
          initialQuiz={editingQuiz}
          categories={categories}
          onAddCustomCategory={addCustomCategory}
          onBack={() => setScreen('dashboard')}
          onSaveQuiz={async (quizId, metadata, questions) => {
            let saved: QuizWithQuestions;
            if (quizId) {
              saved = await saveQuizWithQuestions(quizId, metadata, questions);
            } else {
              saved = await createQuiz(metadata, questions);
            }
            setEditingQuiz(saved);
            showToast(`Đã lưu bộ câu hỏi "${saved.title}" (${saved.questions.length} câu)!`);
            return saved;
          }}
          onSaveAndPlay={async (quizId, metadata, questions) => {
            let saved: QuizWithQuestions;
            if (quizId) {
              saved = await saveQuizWithQuestions(quizId, metadata, questions);
            } else {
              saved = await createQuiz(metadata, questions);
            }
            setEditingQuiz(saved);
            setSetupQuiz(saved);
          }}
        />
      ) : (
        <DashboardPage
          quizzes={quizzes}
          categories={categories}
          isLoading={isLoading}
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          currentTheme={settings.theme}
          savedSession={savedSession}
          onSearchChange={setSearchQuery}
          onCategoryChange={setSelectedCategory}
          onThemeChange={(theme: AppThemeId) => updateSettings({ theme })}
          onCreateNew={handleOpenCreateQuiz}
          onPlayQuiz={handleOpenPlaySetup}
          onEditQuiz={handleOpenEditQuiz}
          onDuplicateQuiz={handleDuplicateQuiz}
          onDeleteQuiz={(q) => setQuizToDelete(q)}
          onOpenGuide={() => setShowGuideModal(true)}
          onRestoreSamples={async () => {
            await restoreSamples();
            showToast('Đã khôi phục 3 bộ câu hỏi giáo lý mẫu!');
          }}
          onResumeSavedSession={handleResumeSavedSession}
          onDiscardSavedSession={handleDiscardSavedSession}
        />
      )}

      {/* Pre-Game Settings Modal */}
      <GameSetupModal
        open={setupQuiz !== null}
        quiz={setupQuiz}
        settings={settings}
        onUpdateSettings={updateSettings}
        onClose={() => setSetupQuiz(null)}
        onStartPresentation={(chosenSettings) => {
          if (!setupQuiz) return;
          startGame(setupQuiz, chosenSettings);
          setSetupQuiz(null);
          setScreen('presentation');
        }}
      />

      {/* Delete Quiz Confirmation Modal */}
      <DeleteConfirmModal
        open={quizToDelete !== null}
        title={`Xóa bộ câu hỏi "${quizToDelete?.title}"?`}
        description="Tất cả các câu hỏi trong bộ này sẽ bị xóa khỏi trình duyệt. Hành động này không thể hoàn tác."
        confirmLabel="Xóa bộ câu hỏi"
        onConfirm={handleConfirmDeleteQuiz}
        onCancel={() => setQuizToDelete(null)}
      />

      {/* User Guide Modal */}
      <UserGuideModal
        open={showGuideModal}
        onClose={() => setShowGuideModal(false)}
      />
    </div>
  );
};
