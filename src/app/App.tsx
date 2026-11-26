import React, { Suspense, lazy, useEffect, useState } from 'react';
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
import { GameSetupModal } from '@/features/game-settings/GameSetupModal';
import { DeleteConfirmModal } from '@/features/quiz-management/DeleteConfirmModal';
import { Lesson } from '@/types/lesson';
import { CUTE_ILLUSTRATIONS } from '@/assets/illustrations';
import { audioManager } from '@/services/audioManager';

const QuizEditorPage = lazy(() => import('@/features/question-editor/QuizEditorPage').then((m) => ({ default: m.QuizEditorPage })));
const QuizzesPage = lazy(() => import('@/features/quiz-management/QuizzesPage').then((m) => ({ default: m.QuizzesPage })));
const GamesHubPage = lazy(() => import('@/features/game-platform/GamesHubPage').then((m) => ({ default: m.GamesHubPage })));
const LessonsPage = lazy(() => import('@/features/lessons/LessonsPage').then((m) => ({ default: m.LessonsPage })));
const BackupPage = lazy(() => import('@/features/backup/BackupPage').then((m) => ({ default: m.BackupPage })));
const SlidesPage = lazy(() => import('@/features/slides/SlidesPage').then((m) => ({ default: m.SlidesPage })));
const VideoLessonPage = lazy(() => import('@/features/video/VideoLessonPage').then((m) => ({ default: m.VideoLessonPage })));
const GamePresentationPage = lazy(() => import('@/features/game-player/GamePresentationPage').then((m) => ({ default: m.GamePresentationPage })));
const ImportExportModal = lazy(() => import('@/features/import-export/ImportExportModal').then((m) => ({ default: m.ImportExportModal })));
const LessonAiQuizPage = lazy(() => import('@/features/lessons/LessonAiQuizPage').then((m) => ({ default: m.LessonAiQuizPage })));
const LoadingView = () => <div role="status" className="p-8 text-center text-sm font-medium text-[#7A6352]">Đang mở…</div>;

class ViewErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset?: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onReset?: () => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-md rounded-2xl border border-[#E5D5BE] bg-[#FFFCF7] p-6 text-center shadow-storybook space-y-3">
          <h2 className="font-serif text-lg font-bold text-[#3D2C1E]">Không tải được màn hình</h2>
          <p className="text-sm text-[#5B4636]">
            Phiên bản ứng dụng vừa được cập nhật. Vui lòng tải lại trang (dữ liệu của bạn vẫn an toàn).
          </p>
          <div className="flex justify-center gap-2">
            {this.props.onReset && (
              <button
                type="button"
                className="rounded-xl border border-[#DECBB2] bg-[#FFFCF7] px-4 py-2 text-sm font-semibold text-[#5B4636] hover:bg-[#F5E9D5]"
                onClick={() => {
                  this.setState({ hasError: false });
                  this.props.onReset?.();
                }}
              >
                Quay lại
              </button>
            )}
            <button
              type="button"
              className="rounded-xl bg-[#5B4636] px-4 py-2 text-sm font-semibold text-[#FFF9EE] hover:bg-[#463528]"
              onClick={() => window.location.reload()}
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

type ActiveView = 'shell' | 'editor' | 'lesson-ai' | 'presentation' | 'backup' | 'slides' | 'video';

export const App: React.FC = () => {
  const {
    quizzes,
    categories,
    isLoading,
    searchQuery,
    selectedCategory,
    initialize,
    refreshQuizzes,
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
  const [sourceLessons, setSourceLessons] = useState<Lesson[]>([]);
  const [videoLesson, setVideoLesson] = useState<Lesson | null>(null);
  const [createLessonRequest, setCreateLessonRequest] = useState(0);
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
    setActiveTab('lessons');
    setView('shell');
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
    const { exportQuizToExcel } = await import('@/services/importExportService');
    exportQuizToExcel(full);
    showToast(`Đã xuất file Excel "${full.title}.xlsx"`);
  };

  const handleExportJson = async (quiz: Quiz) => {
    const full = await getQuizWithQuestions(quiz.id);
    if (!full) return;
    const { exportQuizToJson } = await import('@/services/importExportService');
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
      <Suspense fallback={<LoadingView />}><GamePresentationPage
        onExitToDashboard={() => {
          setSavedSession(loadSavedSessionFromStorage());
          setView('shell');
        }}
        onChooseOtherQuiz={() => {
          setSavedSession(loadSavedSessionFromStorage());
          setActiveTab('games');
          setView('shell');
        }}
      /></Suspense>
    );
  }

  if (view === 'backup') return <ViewErrorBoundary onReset={() => setView('shell')}><Suspense fallback={<LoadingView />}><BackupPage onBack={() => setView('shell')} onImported={() => { void refreshQuizzes(); setSavedSession(loadSavedSessionFromStorage()); setView('shell'); }} /></Suspense></ViewErrorBoundary>;
  if (view === 'slides') return <ViewErrorBoundary onReset={() => { setActiveTab('lessons'); setView('shell'); }}><Suspense fallback={<LoadingView />}><SlidesPage initialLessons={sourceLessons} onBack={() => { setActiveTab('lessons'); setView('shell'); }} /></Suspense></ViewErrorBoundary>;
  if (view === 'video' && videoLesson) return <ViewErrorBoundary onReset={() => { setActiveTab('lessons'); setView('shell'); }}><Suspense fallback={<LoadingView />}><VideoLessonPage lesson={videoLesson} onBack={() => { setActiveTab('lessons'); setView('shell'); }} /></Suspense></ViewErrorBoundary>;

  if (view === 'lesson-ai') {
    return <ViewErrorBoundary onReset={() => { setActiveTab('lessons'); setView('shell'); }}><Suspense fallback={<LoadingView />}><LessonAiQuizPage lessons={sourceLessons} onBack={() => { setActiveTab('lessons'); setView('shell'); }}
      onSave={async (metadata, questions, play) => {
        const created = await createQuiz(metadata, questions);
        setActiveTab('quizzes'); setView('shell');
        if (play) setSetupQuiz(created);
        showToast(`Đã lưu bộ câu hỏi "${created.title}".`);
      }} /></Suspense></ViewErrorBoundary>;
  }

  if (view === 'editor') {
    return (
      <>
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 rounded-xl border border-[#A9C295] bg-[#3B6E45] px-4 py-2.5 text-sm font-semibold text-[#FFF9EE] shadow-storybook-lg"
          >
            {toastMessage}
          </div>
        )}

        <Suspense fallback={<LoadingView />}><QuizEditorPage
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
        /></Suspense>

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
      onOpenBackup={() => setView('backup')}
    >
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-[#A9C295] bg-[#3B6E45] px-4 py-2.5 text-sm font-semibold text-[#FFF9EE] shadow-storybook-lg"
        >
          {toastMessage}
        </div>
      )}

      {activeTab === 'home' && (
        <DashboardPage
          quizzes={quizzes}
          isLoading={isLoading}
          savedSession={savedSession}
          onCreateNew={handleOpenCreateQuiz}
          onCreateLesson={() => { setCreateLessonRequest((n) => n + 1); setActiveTab('lessons'); }}
          onOpenLessons={() => setActiveTab('lessons')}
          onOpenAiWizard={handleOpenAiWizard}
          onOpenSlides={(lessons = []) => { setSourceLessons(lessons); setView('slides'); }}
          onGenerateQuestionsFromLesson={(lesson) => { setSourceLessons([lesson]); setView('lesson-ai'); }}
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
      )}

      {activeTab === 'lessons' && <Suspense fallback={<LoadingView />}><LessonsPage createRequest={createLessonRequest} onCreateHandled={() => setCreateLessonRequest(0)} onGenerateQuestions={(lessons) => { setSourceLessons(lessons); setView('lesson-ai'); }} onOpenSlides={(lessons) => { setSourceLessons(lessons); setView('slides'); }} onOpenVideo={(lesson) => { setVideoLesson(lesson); setView('video'); }} /></Suspense>}

      {activeTab === 'quizzes' && (
        <Suspense fallback={<LoadingView />}><QuizzesPage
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
        /></Suspense>
      )}

      {activeTab === 'games' && (
        <Suspense fallback={<LoadingView />}><GamesHubPage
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
        /></Suspense>
      )}

      {/* Quick Pre-Game Setup Modal */}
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

      {/* Import Excel / JSON Modal */}
      {showImportModal && <Suspense fallback={<LoadingView />}><ImportExportModal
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
      /></Suspense>}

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
