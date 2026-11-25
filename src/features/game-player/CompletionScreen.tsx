import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  RotateCcw,
  Home,
  BookOpen,
  Shuffle,
  Trophy,
  Award,
} from 'lucide-react';
import { GameSettings } from '@/types/quiz';
import { ReplayOptions } from '@/stores/gameStore';
import { Button } from '@/components/ui/button';
import { audioManager } from '@/services/audioManager';

interface CompletionScreenProps {
  quizTitle: string;
  quizCategory: string;
  totalQuestions: number;
  settings: GameSettings;
  teamAScore: number;
  teamBScore: number;
  onReplay: (options?: ReplayOptions) => void;
  onBackHome: () => void;
  onChooseOtherQuiz: () => void;
}

export const CompletionScreen: React.FC<CompletionScreenProps> = ({
  quizTitle,
  quizCategory,
  totalQuestions,
  settings,
  teamAScore,
  teamBScore,
  onReplay,
  onBackHome,
  onChooseOtherQuiz,
}) => {
  useEffect(() => {
    if (settings.revealSoundEnabled) {
      audioManager.play('victory');
    }
    if (settings.confettiEnabled && !settings.reduceMotion) {
      try {
        confetti({
          particleCount: 80,
          spread: 75,
          origin: { y: 0.6 },
        });
      } catch {
        // Ignore in headless test environment
      }
    }
  }, [
    settings.confettiEnabled,
    settings.reduceMotion,
    settings.revealSoundEnabled,
  ]);

  return (
    <div className="flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-center shadow-lg space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 border border-amber-200 text-amber-500">
          <Award className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Hoàn thành bài học giáo lý
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
            Chúc mừng các em đã hoàn thành hành trình khám phá giáo lý!
          </h1>
          <p className="text-sm font-medium text-slate-500">
            {quizTitle} • {quizCategory}
          </p>
        </div>

        <div className="mx-auto max-w-md rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="text-xl sm:text-2xl font-bold text-emerald-800">
            Đã học {totalQuestions} câu giáo lý bổ ích!
          </p>
        </div>

        {settings.playMode === 'two-teams' && (
          <div className="mx-auto max-w-md grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3">
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-blue-900">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                <span>{settings.teamAName}</span>
              </div>
              <p className="text-xl font-bold text-slate-900 mt-0.5">
                {teamAScore} điểm
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3">
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-rose-900">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                <span>{settings.teamBName}</span>
              </div>
              <p className="text-xl font-bold text-slate-900 mt-0.5">
                {teamBScore} điểm
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onReplay({ keepOrder: true })}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Chơi lại (Giữ thứ tự)
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onReplay({ reshuffleQuestions: true, reshuffleAnswers: false })
            }
          >
            <Shuffle className="w-3.5 h-3.5" />
            Chơi lại (Trộn câu)
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-4 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={onChooseOtherQuiz}
          >
            <BookOpen className="w-4 h-4" />
            Chọn trò chơi khác
          </Button>
          <Button type="button" variant="default" onClick={onBackHome}>
            <Home className="w-4 h-4" />
            Về trang chủ
          </Button>
        </div>
      </div>
    </div>
  );
};
