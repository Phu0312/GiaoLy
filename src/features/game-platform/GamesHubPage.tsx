import React, { useEffect, useState } from 'react';
import { GameSettings, Quiz, QuizWithQuestions } from '@/types/quiz';
import { audioManager } from '@/services/audioManager';

interface Props {
  quizzes: Quiz[];
  preselectedQuizId: string | null;
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onLoadQuizWithQuestions: (quizId: string) => Promise<QuizWithQuestions | null>;
  onStartGame: (quiz: QuizWithQuestions, chosenSettings: GameSettings) => void;
  onCreateNewQuiz: () => void;
}

export const GamesHubPage: React.FC<Props> = ({ quizzes, preselectedQuizId, settings, onUpdateSettings, onLoadQuizWithQuestions, onStartGame, onCreateNewQuiz }) => {
  const [selectedQuizId, setSelectedQuizId] = useState(preselectedQuizId || quizzes[0]?.id || '');
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (preselectedQuizId) setSelectedQuizId(preselectedQuizId); }, [preselectedQuizId]);
  const selectedQuiz = quizzes.find((quiz) => quiz.id === selectedQuizId) || quizzes[0];
  const start = async () => {
    if (!selectedQuiz || launching) return;
    setLaunching(true); setError('');
    try {
      const full = await onLoadQuizWithQuestions(selectedQuiz.id);
      if (!full || !full.questions.length) { setError('Bộ câu hỏi chưa có câu hỏi để chơi.'); return; }
      audioManager.unlock(); audioManager.setVolume(settings.volume);
      onStartGame(full, { ...settings, gameMode: 'classic-quiz', playMode: 'catechist', surpriseGift: { ...settings.surpriseGift, enabled: false } });
    } catch (e) { setError(e instanceof Error ? e.message : 'Không thể bắt đầu trò chơi.'); }
    finally { setLaunching(false); }
  };
  return <div data-testid="games-hub-page" className="mx-auto max-w-2xl space-y-5">
    <div><h1 className="text-2xl font-bold">Đố vui giáo lý ABCD</h1><p className="text-sm text-slate-600">Chọn bộ câu hỏi và trình chiếu. Giáo lý viên chủ động công bố đáp án.</p></div>
    {!quizzes.length ? <div className="rounded-xl border bg-white p-6"><p>Chưa có bộ câu hỏi.</p><button className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-white" onClick={onCreateNewQuiz}>Tạo bộ câu hỏi</button></div> : <div className="space-y-4 rounded-xl border bg-white p-5">
      <label className="block text-sm font-semibold">Bộ câu hỏi<select className="mt-1 w-full rounded-lg border p-3" value={selectedQuiz?.id || ''} onChange={(e) => setSelectedQuizId(e.target.value)}>{quizzes.map((quiz) => <option key={quiz.id} value={quiz.id}>{quiz.title} ({quiz.questionCount} câu)</option>)}</select></label>
      <label className="block text-sm font-semibold">Thời gian mỗi câu<select className="mt-1 w-full rounded-lg border p-3" value={settings.timePerQuestion} onChange={(e) => onUpdateSettings({ timePerQuestion: Number(e.target.value) })}>{[0, 15, 20, 30, 45].map((value) => <option key={value} value={value}>{value === 0 ? 'Không giới hạn' : `${value} giây`}</option>)}</select></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.shuffleQuestions} onChange={(e) => onUpdateSettings({ shuffleQuestions: e.target.checked })}/>Trộn câu hỏi</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.shuffleAnswers} onChange={(e) => onUpdateSettings({ shuffleAnswers: e.target.checked })}/>Trộn đáp án</label>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button disabled={launching} onClick={() => void start()} className="rounded-lg bg-blue-600 px-5 py-3 font-bold text-white disabled:opacity-50">{launching ? 'Đang mở…' : 'Bắt đầu trình chiếu'}</button>
    </div>}
  </div>;
};
