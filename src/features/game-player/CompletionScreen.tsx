import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  RotateCcw,
  Home,
  BookOpen,
  Shuffle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { GameSettings } from '@/types/quiz';
import { ReplayOptions } from '@/stores/gameStore';
import { Button } from '@/components/ui/button';
import { LittleAngelMascot } from '@/components/FaithDecorations';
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
          particleCount: 90,
          spread: 80,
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
      <div className="relative w-full max-w-2xl rounded-3xl border-4 border-[#BDE7FF] bg-white/95 p-6 sm:p-8 text-center shadow-2xl">
        {/* Cute Mascot & Stars */}
        <div className="mx-auto mb-2 flex items-center justify-center gap-3">
          <span className="text-2xl">🌟</span>
          <LittleAngelMascot className="w-20 h-20" mood="cheering" />
          <span className="text-2xl">🎉</span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1B8] px-3.5 py-0.5 text-xs font-black text-amber-900 border border-amber-300 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          HOÀN THÀNH BÀI HỌC GIÁO LÝ
        </span>

        <h1 className="text-xl sm:text-3xl font-black text-slate-800 leading-tight mb-1.5">
          Chúc mừng các em đã hoàn thành hành trình khám phá giáo lý!
        </h1>

        <p className="text-sm sm:text-base font-bold text-sky-700 mb-4">
          Bộ câu hỏi: "{quizTitle}" ({quizCategory})
        </p>

        {/* Summary Card */}
        <div className="mx-auto max-w-md rounded-2xl border-2 border-emerald-200 bg-[#CFF5D2]/45 p-3.5 mb-4">
          <p className="text-xs font-extrabold text-emerald-900 uppercase tracking-wide">
            Tổng kết hành trình hôm nay
          </p>
          <p className="text-2xl sm:text-3xl font-black text-emerald-800 mt-0.5">
            Đã học {totalQuestions} câu giáo lý bổ ích! ✨
          </p>
        </div>

        {/* Optional Two-Team Final Scoreboard */}
        {settings.playMode === 'two-teams' && (
          <div className="mx-auto max-w-md grid grid-cols-2 gap-3 mb-4">
            <div className="rounded-2xl border-2 border-sky-300 bg-[#BDE7FF]/40 p-2.5">
              <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-sky-900">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                <span>{settings.teamAName}</span>
              </div>
              <p className="text-xl font-black text-sky-950 mt-0.5">
                {teamAScore} điểm
              </p>
            </div>
            <div className="rounded-2xl border-2 border-pink-300 bg-[#FFD6E7]/40 p-2.5">
              <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-pink-900">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                <span>{settings.teamBName}</span>
              </div>
              <p className="text-xl font-black text-pink-950 mt-0.5">
                {teamBScore} điểm
              </p>
            </div>
          </div>
        )}

        {/* Replay Options */}
        <div className="space-y-2 mb-4">
          <p className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
            Tùy chọn chơi lại bộ câu hỏi này
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              type="button"
              variant="default"
              size="default"
              onClick={() => onReplay({ keepOrder: true })}
            >
              <RotateCcw className="w-4 h-4" />
              Chơi lại (Giữ nguyên thứ tự)
            </Button>

            <Button
              type="button"
              variant="pastelYellow"
              size="default"
              onClick={() =>
                onReplay({ reshuffleQuestions: true, reshuffleAnswers: false })
              }
            >
              <Shuffle className="w-4 h-4" />
              Chơi lại (Trộn lại câu hỏi)
            </Button>

            <Button
              type="button"
              variant="pastelPink"
              size="default"
              onClick={() =>
                onReplay({ reshuffleQuestions: true, reshuffleAnswers: true })
              }
            >
              <Shuffle className="w-4 h-4" />
              Chơi lại (Trộn câu & đáp án)
            </Button>
          </div>
        </div>

        {/* Navigation Back Home / Choose Another Quiz */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-3 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={onChooseOtherQuiz}
          >
            <BookOpen className="w-4 h-4 text-sky-600" />
            Chọn bộ câu hỏi khác
          </Button>

          <Button
            type="button"
            variant="emerald"
            size="default"
            onClick={onBackHome}
          >
            <Home className="w-4 h-4" />
            Về trang chủ
          </Button>
        </div>
      </div>
    </div>
  );
};
