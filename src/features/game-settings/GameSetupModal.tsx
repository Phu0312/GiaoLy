import React from 'react';
import { Clock, Play, Shuffle, X } from 'lucide-react';
import { GameSettings, QuizWithQuestions } from '@/types/quiz';
import { audioManager } from '@/services/audioManager';
import { Button } from '@/components/ui/button';
import { LittleAngelMascot } from '@/components/FaithDecorations';

interface Props {
  open: boolean;
  quiz: QuizWithQuestions | null;
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onStartPresentation: (settings: GameSettings) => void;
  onClose: () => void;
}

export const GameSetupModal: React.FC<Props> = ({
  open,
  quiz,
  settings,
  onUpdateSettings,
  onStartPresentation,
  onClose,
}) => {
  if (!open || !quiz) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt trò chơi ABCD"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1E14]/55 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-lg space-y-5 rounded-3xl border border-[#DECAB0] bg-[#FFFCF7] p-6 shadow-storybook-lg">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng cài đặt"
          className="absolute top-4 right-4 rounded-lg bg-[#F5E9D5] p-1.5 text-[#5B4636] hover:bg-[#EAD8BA]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3">
          <LittleAngelMascot className="w-12 h-12 shrink-0" mood="happy" />
          <div className="min-w-0">
            <h2 className="font-serif text-xl font-bold text-[#3D2C1E]">
              Đố vui giáo lý ABCD
            </h2>
            <p className="text-sm text-[#7A6352] truncate">
              {quiz.title} · {quiz.questions.length} câu
            </p>
          </div>
        </div>

        <label className="block space-y-1.5 text-sm font-semibold text-[#4A382B]">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#9A7438]" />
            Thời gian mỗi câu
          </span>
          <select
            className="sb-input h-10"
            value={settings.timePerQuestion}
            onChange={(e) =>
              onUpdateSettings({ timePerQuestion: Number(e.target.value) })
            }
          >
            {[0, 15, 20, 30, 45].map((value) => (
              <option key={value} value={value}>
                {value === 0 ? 'Không giới hạn' : `${value} giây`}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="flex items-center gap-2 rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] px-3 py-2 text-sm font-medium text-[#4A382B] cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-[#5B4636]"
              checked={settings.shuffleQuestions}
              onChange={(e) =>
                onUpdateSettings({ shuffleQuestions: e.target.checked })
              }
            />
            <Shuffle className="w-3.5 h-3.5 text-[#9A7438]" />
            <span>Trộn câu hỏi</span>
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] px-3 py-2 text-sm font-medium text-[#4A382B] cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-[#5B4636]"
              checked={settings.shuffleAnswers}
              onChange={(e) =>
                onUpdateSettings({ shuffleAnswers: e.target.checked })
              }
            />
            <Shuffle className="w-3.5 h-3.5 text-[#9A7438]" />
            <span>Trộn đáp án</span>
          </label>
        </div>

        <div className="flex justify-end gap-2.5 pt-2 border-t border-[#EFE3D2]">
          <Button type="button" variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button
            type="button"
            variant="default"
            onClick={() => {
              audioManager.unlock();
              audioManager.setVolume(settings.volume);
              onStartPresentation({
                ...settings,
                gameMode: 'classic-quiz',
                playMode: 'catechist',
                surpriseGift: { ...settings.surpriseGift, enabled: false },
              });
            }}
          >
            <Play className="w-4 h-4 fill-current text-[#F5DE9B]" />
            Bắt đầu
          </Button>
        </div>
      </div>
    </div>
  );
};
