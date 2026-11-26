import React, { useEffect, useState } from 'react';
import { Clock, Play, Plus, Shuffle } from 'lucide-react';
import { GameSettings, Quiz, QuizWithQuestions } from '@/types/quiz';
import { audioManager } from '@/services/audioManager';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { LittleAngelMascot, StorybookOrnament } from '@/components/FaithDecorations';

interface Props {
  quizzes: Quiz[];
  preselectedQuizId: string | null;
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onLoadQuizWithQuestions: (quizId: string) => Promise<QuizWithQuestions | null>;
  onStartGame: (quiz: QuizWithQuestions, chosenSettings: GameSettings) => void;
  onCreateNewQuiz: () => void;
}

export const GamesHubPage: React.FC<Props> = ({
  quizzes,
  preselectedQuizId,
  settings,
  onUpdateSettings,
  onLoadQuizWithQuestions,
  onStartGame,
  onCreateNewQuiz,
}) => {
  const [selectedQuizId, setSelectedQuizId] = useState(
    preselectedQuizId || quizzes[0]?.id || ''
  );
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (preselectedQuizId) setSelectedQuizId(preselectedQuizId);
  }, [preselectedQuizId]);

  const selectedQuiz =
    quizzes.find((quiz) => quiz.id === selectedQuizId) || quizzes[0];

  const start = async () => {
    if (!selectedQuiz || launching) return;
    setLaunching(true);
    setError('');
    try {
      const full = await onLoadQuizWithQuestions(selectedQuiz.id);
      if (!full || !full.questions.length) {
        setError('Bộ câu hỏi chưa có câu hỏi để chơi.');
        return;
      }
      audioManager.unlock();
      audioManager.setVolume(settings.volume);
      onStartGame(full, {
        ...settings,
        gameMode: 'classic-quiz',
        playMode: 'catechist',
        surpriseGift: { ...settings.surpriseGift, enabled: false },
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Không thể bắt đầu trò chơi.'
      );
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div data-testid="games-hub-page" className="mx-auto max-w-2xl space-y-6">
      <div className="text-center space-y-2">
        <LittleAngelMascot className="mx-auto w-16 h-16" mood="happy" />
        <StorybookOrnament />
        <h1 className="sb-h1">Đố vui giáo lý ABCD</h1>
        <p className="text-sm text-[#7A6352]">
          Trình chiếu câu hỏi trên lớp học — các em giơ tay trả lời, Giáo lý viên chủ động công bố đáp án.
        </p>
      </div>

      {!quizzes.length ? (
        <EmptyState
          title="Chưa có bộ câu hỏi nào"
          description="Hãy tạo bộ câu hỏi đầu tiên trước khi bắt đầu giờ đố vui."
          action={
            <Button type="button" variant="default" onClick={onCreateNewQuiz}>
              <Plus className="w-4 h-4" />
              Tạo bộ câu hỏi
            </Button>
          }
        />
      ) : (
        <div className="sb-card p-5 sm:p-6 space-y-5">
          <label className="block space-y-1.5 text-sm font-semibold text-[#4A382B]">
            <span>Chọn bộ câu hỏi</span>
            <select
              className="sb-input h-11 font-semibold"
              value={selectedQuiz?.id || ''}
              onChange={(e) => setSelectedQuizId(e.target.value)}
            >
              {quizzes.map((quiz) => (
                <option key={quiz.id} value={quiz.id}>
                  {quiz.title} ({quiz.questionCount} câu)
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5 text-sm font-semibold text-[#4A382B]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#9A7438]" />
              Thời gian suy nghĩ mỗi câu
            </span>
            <select
              className="sb-input h-11"
              value={settings.timePerQuestion}
              onChange={(e) =>
                onUpdateSettings({ timePerQuestion: Number(e.target.value) })
              }
            >
              {[0, 15, 20, 30, 45].map((value) => (
                <option key={value} value={value}>
                  {value === 0 ? 'Không giới hạn thời gian' : `${value} giây`}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="flex items-center gap-2.5 rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] px-3.5 py-2.5 text-sm font-medium text-[#4A382B] cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded accent-[#5B4636]"
                checked={settings.shuffleQuestions}
                onChange={(e) =>
                  onUpdateSettings({ shuffleQuestions: e.target.checked })
                }
              />
              <Shuffle className="w-3.5 h-3.5 text-[#9A7438]" />
              <span>Trộn thứ tự câu hỏi</span>
            </label>

            <label className="flex items-center gap-2.5 rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] px-3.5 py-2.5 text-sm font-medium text-[#4A382B] cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded accent-[#5B4636]"
                checked={settings.shuffleAnswers}
                onChange={(e) =>
                  onUpdateSettings({ shuffleAnswers: e.target.checked })
                }
              />
              <Shuffle className="w-3.5 h-3.5 text-[#9A7438]" />
              <span>Trộn vị trí đáp án A/B/C/D</span>
            </label>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-[#DDA8B1] bg-[#EFCBD1]/55 p-3 text-sm font-medium text-[#7A222E]"
            >
              {error}
            </p>
          )}

          <div className="pt-1">
            <Button
              type="button"
              variant="default"
              size="xl"
              disabled={launching}
              onClick={() => void start()}
              className="w-full font-bold"
            >
              <Play className="w-4 h-4 fill-current text-[#F5DE9B]" />
              {launching ? 'Đang mở…' : 'Bắt đầu trình chiếu'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
