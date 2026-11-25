import React, { useEffect, useState } from 'react';
import {
  Quiz,
  QuizWithQuestions,
  SavedGameSession,
  LiturgicalSeasonId,
} from '@/types/quiz';
import { useQuizStore } from '@/stores/quizStore';
import {
  useGameStore,
  loadSavedSessionFromStorage,
} from '@/stores/gameStore';
import { AppShell, PrimaryTab } from '@/components/layout/AppShell';
import { UserGuideModal } from '@/components/UserGuideModal';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { QuizzesPage } from '@/features/quiz-management/QuizzesPage';
import { QuizEditorPage } from '@/features/question-editor/QuizEditorPage';
import { GamesHubPage } from '@/features/game-platform/GamesHubPage';
import { GameSetupModal } from '@/features/game-settings/GameSetupModal';
import { GamePresentationPage } from '@/features/game-player/GamePresentationPage';
import { DeleteConfirmModal } from '@/features/quiz-management/DeleteConfirmModal';
import { ImportExportModal } from '@/features/import-export/ImportExportModal';
import { AiQuizWizardPage } from '@/features/ai-quiz-generator/AiQuizWizardPage';
import { CatechismLibraryPage } from '@/features/catechism-library/CatechismLibraryPage';
import {
  exportQuizToExcel,
  exportQuizToJson,
} from '@/services/importExportService';
import { CUTE_ILLUSTRATIONS } from '@/assets/illustrations';
import { audioManager } from '@/services/audioManager';

type ActiveView = 'shell' | 'editor' | 'ai-wizard' | 'library' | 'presentation';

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

  const [view, setView] = useState<ActiveView>('shell');
  const [activeTab, setActiveTab] = useState<PrimaryTab>('home');
  const [hubPreselectedQuizId, setHubPreselectedQuizId] = useState<string | null>(
    null
  );
  const [editingQuiz, setEditingQuiz] = useState<QuizWithQuestions | null>(null);
  const [setupQuiz, setSetupQuiz] = useState<QuizWithQuestions | null>(null);
  const [quizToDelete, setQuizToDelete] = useState<Quiz | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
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
    setView('editor');
  };

  const handleOpenAiWizard = () => {
    setView('ai-wizard');
  };

  const handleOpenEditQuiz = async (quiz: Quiz) => {
    const full = await getQuizWithQuestions(quiz.id);
    if (full) {
      setEditingQuiz(full);
      setView('editor');
    }
  };

  const handleOpenPlaySetup = async (quiz: Quiz) => {
    const full = await getQuizWithQuestions(quiz.id);
    if (!full) return;
    if (full.questions.length === 0) {
      showToast('Bộ câu hỏi này chưa có câu hỏi nào. Hãy thêm câu hỏi trước khi chơi!');
      setEditingQuiz(full);
      setView('editor');
      return;
    }
    setSetupQuiz(full);
  };

  const handleChooseGameMode = (quiz?: Quiz) => {
    if (quiz) {
      setHubPreselectedQuizId(quiz.id);
    }
    setActiveTab('games');
    setView('shell');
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

  const handleExportExcel = async (quiz: Quiz) => {
    const full = await getQuizWithQuestions(quiz.id);
    if (!full) return;
    exportQuizToExcel(full);
    showToast(`Đã xuất file Excel "${full.title}.xlsx"`);
  };

  const handleExportJson = async (quiz: Quiz) => {
    const full = await getQuizWithQuestions(quiz.id);
    if (!full) return;
    exportQuizToJson(full);
    showToast(`Đã xuất file JSON "${full.title}.json"`);
  };

  const handleResumeSavedSession = async () => {
    if (!savedSession) return;
    audioManager.unlock();
    const full = await getQuizWithQuestions(savedSession.quizId);
    restoreSession(savedSession, full?.questions ?? []);
    setView('presentation');
  };

  const handleDiscardSavedSession = () => {
    clearSavedSession();
    setSavedSession(null);
  };

  const handleLiturgicalSeasonChange = (season: LiturgicalSeasonId) => {
    updateSettings({ liturgicalSeason: season });
  };

  if (view === 'presentation') {
    return (
      <GamePresentationPage
        onExitToDashboard={() => {
          setSavedSession(loadSavedSessionFromStorage());
          setView('shell');
        }}
        onChooseOtherQuiz={() => {
          setSavedSession(loadSavedSessionFromStorage());
          setActiveTab('games');
          setView('shell');
        }}
      />
    );
  }

  if (view === 'ai-wizard') {
    return (
      <>
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-200 bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
          >
            {toastMessage}
          </div>
        )}

        <AiQuizWizardPage
          categories={categories}
          onAddCustomCategory={addCustomCategory}
          onBack={() => setView('shell')}
          onSaveQuiz={async (metadata, questions) => {
            const created = await createQuiz(metadata, questions);
            setActiveTab('quizzes');
            setView('shell');
            showToast(
              `Đã lưu bộ AI "${created.title}" (${created.questions.length} câu)!`
            );
            return created;
          }}
          onSaveAndPlay={async (metadata, questions) => {
            const created = await createQuiz(metadata, questions);
            setSetupQuiz(created);
            setActiveTab('quizzes');
            setView('shell');
            showToast(
              `Đã lưu bộ AI "${created.title}" — chọn chế độ chơi để bắt đầu!`
            );
          }}
        />
      </>
    );
  }

  if (view === 'library') {
    return <CatechismLibraryPage
      onBack={() => setView('shell')}
      onSaveQuiz={async (metadata, questions) => {
        const created = await createQuiz(metadata, questions);
        setActiveTab('quizzes'); setView('shell');
        showToast(`Đã lưu bộ câu hỏi "${created.title}".`);
        return created;
      }}
      onSaveAndPlay={async (metadata, questions) => {
        const created = await createQuiz(metadata, questions);
        setSetupQuiz(created); setActiveTab('quizzes'); setView('shell');
      }}
    />;
  }

  if (view === 'editor') {
    return (
      <>
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-200 bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
          >
            {toastMessage}
          </div>
        )}

        <QuizEditorPage
          initialQuiz={editingQuiz}
          categories={categories}
          onAddCustomCategory={addCustomCategory}
          onBack={() => setView('shell')}
          onSaveQuiz={async (quizId, metadata, questions) => {
            const saved = quizId
              ? await saveQuizWithQuestions(quizId, metadata, questions)
              : await createQuiz(metadata, questions);
            setEditingQuiz(saved);
            showToast(`Đã lưu "${saved.title}" (${saved.questions.length} câu)`);
            return saved;
          }}
          onSaveAndPlay={async (quizId, metadata, questions) => {
            const saved = quizId
              ? await saveQuizWithQuestions(quizId, metadata, questions)
              : await createQuiz(metadata, questions);
            setEditingQuiz(saved);
            setSetupQuiz(saved);
          }}
        />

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
            setView('presentation');
          }}
        />
      </>
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={(tab) => setActiveTab(tab)}
      liturgicalSeason={settings.liturgicalSeason}
      onLiturgicalSeasonChange={handleLiturgicalSeasonChange}
      onOpenGuide={() => setShowGuideModal(true)}
    >
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-200 bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {activeTab === 'home' && (
        <>
        <div className="mx-auto max-w-6xl px-4 pt-5"><button type="button" onClick={() => setView('library')} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow hover:bg-blue-700">Thư viện giáo lý · Tạo câu hỏi từ PowerPoint</button></div>
        <DashboardPage
          quizzes={quizzes}
          isLoading={isLoading}
          savedSession={savedSession}
          onCreateNew={handleOpenCreateQuiz}
          onOpenAiWizard={handleOpenAiWizard}
          onOpenGamesHub={handleChooseGameMode}
          onOpenAllQuizzes={() => setActiveTab('quizzes')}
          onPlayQuiz={handleOpenPlaySetup}
          onChooseGameMode={handleChooseGameMode}
          onEditQuiz={handleOpenEditQuiz}
          onDuplicateQuiz={handleDuplicateQuiz}
          onDeleteQuiz={(q) => setQuizToDelete(q)}
          onExportExcel={handleExportExcel}
          onExportJson={handleExportJson}
          onRestoreSamples={async () => {
            await restoreSamples();
            showToast('Đã khôi phục 3 bộ câu hỏi mẫu.');
          }}
          onResumeSavedSession={handleResumeSavedSession}
          onDiscardSavedSession={handleDiscardSavedSession}
        />
        </>
      )}

      {activeTab === 'quizzes' && (
        <QuizzesPage
          quizzes={quizzes}
          categories={categories}
          isLoading={isLoading}
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          onSearchChange={setSearchQuery}
          onCategoryChange={setSelectedCategory}
          onCreateNew={handleOpenCreateQuiz}
          onOpenAiWizard={handleOpenAiWizard}
          onOpenImportModal={() => setShowImportModal(true)}
          onRestoreSamples={async () => {
            await restoreSamples();
            showToast('Đã khôi phục 3 bộ câu hỏi mẫu.');
          }}
          onPlayQuiz={handleOpenPlaySetup}
          onChooseGameMode={handleChooseGameMode}
          onEditQuiz={handleOpenEditQuiz}
          onDuplicateQuiz={handleDuplicateQuiz}
          onDeleteQuiz={(q) => setQuizToDelete(q)}
          onExportExcel={handleExportExcel}
          onExportJson={handleExportJson}
        />
      )}

      {activeTab === 'games' && (
        <GamesHubPage
          quizzes={quizzes}
          preselectedQuizId={hubPreselectedQuizId}
          settings={settings}
          onUpdateSettings={updateSettings}
          onLoadQuizWithQuestions={getQuizWithQuestions}
          onStartGame={(quiz, chosenSettings) => {
            startGame(quiz, chosenSettings);
            setView('presentation');
          }}
          onCreateNewQuiz={handleOpenCreateQuiz}
        />
      )}

      {/* Quick Pre-Game Setup Modal (from QuizCard "Chơi ngay") */}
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
          setView('presentation');
        }}
      />

      {/* Import Excel / JSON Modal (from Bộ câu hỏi page) */}
      <ImportExportModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        mode="create-quiz"
        onImportQuestions={async (questions, quizMeta) => {
          const created = await createQuiz(
            {
              title: quizMeta?.title || 'Bộ câu hỏi nhập từ file',
              description: quizMeta?.description || '',
              category: quizMeta?.category || 'Kiến thức giáo lý tổng hợp',
              coverImage: CUTE_ILLUSTRATIONS.jesusGoodShepherd,
              recommendedAge: '7–10 tuổi (Chung)',
              difficulty: 'Dễ',
            },
            questions
          );
          showToast(
            `Đã nhập bộ "${created.title}" (${created.questions.length} câu)!`
          );
        }}
      />

      {/* Delete Quiz Confirmation Modal */}
      <DeleteConfirmModal
        open={quizToDelete !== null}
        title={`Xóa bộ câu hỏi "${quizToDelete?.title}"?`}
        description="Tất cả các câu hỏi trong bộ này sẽ bị xóa khỏi trình duyệt và không thể hoàn tác."
        confirmLabel="Xóa bộ câu hỏi"
        onConfirm={handleConfirmDeleteQuiz}
        onCancel={() => setQuizToDelete(null)}
      />

      {/* User Guide Modal */}
      <UserGuideModal
        open={showGuideModal}
        onClose={() => setShowGuideModal(false)}
      />
    </AppShell>
  );
};
