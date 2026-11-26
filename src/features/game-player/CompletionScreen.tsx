import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  RotateCcw,
  Home,
  BookOpen,
  Shuffle,
  Trophy,
} from 'lucide-react';
import { GameSettings } from '@/types/quiz';
import { ReplayOptions } from '@/stores/gameStore';
import { Button } from '@/components/ui/button';
import { audioManager } from '@/services/audioManager';
import { LittleAngelMascot, StorybookOrnament } from '@/components/FaithDecorations';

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
    <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden">
      <div className="w-full max-w-2xl rounded-3xl border-2 border-[#DFC9A8] bg-[#FFFCF7] p-6 sm:p-8 text-center shadow-storybook-lg space-y-5">
        <LittleAngelMascot className="mx-auto w-20 h-20" mood="cheering" />

        <div className="space-y-1.5">
          <StorybookOrnament />
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7438] pt-1">
            Hoàn thành giờ đố vui giáo lý
          </p>
          <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#3D2C1E] leading-snug">
            Chúc mừng các em đã hoàn thành hành trình khám phá giáo lý!
          </h1>
          <p className="text-sm font-medium text-[#7A6352]">
            {quizTitle} • {quizCategory}
          </p>
        </div>

        <div className="mx-auto max-w-md rounded-2xl border border-[#99B882] bg-[#C7D9B7]/50 p-4">
          <p className="font-serif text-xl sm:text-2xl font-bold text-[#223B1E]">
            Đã học {totalQuestions} câu giáo lý bổ ích!
          </p>
        </div>

        {settings.playMode === 'two-teams' && (
          <div className="mx-auto max-w-md grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#82B6CC] bg-[#B9DDEB]/50 p-3">
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-[#1D3542]">
                <Trophy className="w-3.5 h-3.5 text-[#9A7438]" />
                <span>{settings.teamAName}</span>
              </div>
              <p className="text-xl font-bold text-[#3D2C1E] mt-0.5">
                {teamAScore} điểm
              </p>
            </div>
            <div className="rounded-xl border border-[#D69CA6] bg-[#EFCBD1]/55 p-3">
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-[#421C23]">
                <Trophy className="w-3.5 h-3.5 text-[#9A7438]" />
                <span>{settings.teamBName}</span>
              </div>
              <p className="text-xl font-bold text-[#3D2C1E] mt-0.5">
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

        <div className="flex flex-wrap items-center justify-center gap-3 pt-4 border-t border-[#EFE3D2]">
          <Button
            type="button"
            variant="outline"
            onClick={onChooseOtherQuiz}
          >
            <BookOpen className="w-4 h-4" />
            Chọn bộ câu hỏi khác
          </Button>
          <Button type="button" variant="default" onClick={onBackHome}>
            <Home className="w-4 h-4 text-[#F5DE9B]" />
            Về trang chủ
          </Button>
        </div>
      </div>
    </div>
  );
};
