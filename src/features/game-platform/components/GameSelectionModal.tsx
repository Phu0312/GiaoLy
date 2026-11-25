import React from 'react';
import {
  Compass,
  Grid,
  HelpCircle,
  Mountain,
  Play,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { GameModeId, LiturgicalSeasonId, QuizWithQuestions } from '@/types/quiz';
import { LiturgicalSelector } from '@/features/liturgical-seasons/LiturgicalSelector';

export interface GameModeMeta {
  id: GameModeId;
  title: string;
  subtitle: string;
  description: string;
  ageRange: string;
  suggestedPlayers: string;
  badgeColor: string;
  cardBorder: string;
  cardBg: string;
  buttonBg: string;
}

export const GAME_MODES_META: GameModeMeta[] = [
  {
    id: 'classic-quiz',
    title: 'Đố Vui ABCD',
    subtitle: 'Trắc nghiệm Giáo lý truyền thống',
    description:
      'Trình chiếu từng câu hỏi lớn với 4 đáp án A, B, C, D rõ ràng trên TV hoặc máy chiếu.',
    ageRange: '7–10 tuổi',
    suggestedPlayers: 'Cả lớp hoặc 2 đội',
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
    cardBorder: 'border-sky-200 hover:border-sky-400',
    cardBg: 'from-sky-50/90 via-white to-sky-50/40',
    buttonBg: 'bg-sky-600 hover:bg-sky-700 text-white',
  },
  {
    id: 'mystery-tiles',
    title: 'Lật Ô Bí Mật',
    subtitle: 'Khám Phá Ô Cửa Bí Mật & Bức Tranh Đức Tin',
    description:
      'Các em chọn mở từng ô cửa pastel để giải đố và hé lộ dần bức tranh Công giáo ẩn phía sau.',
    ageRange: '7–10 tuổi',
    suggestedPlayers: 'Cả lớp xung phong / 2 đội',
    badgeColor: 'bg-pink-100 text-pink-800 border-pink-200',
    cardBorder: 'border-pink-200 hover:border-pink-400',
    cardBg: 'from-pink-50/90 via-white to-pink-50/40',
    buttonBg: 'bg-pink-600 hover:bg-pink-700 text-white',
  },
  {
    id: 'lucky-wheel',
    title: 'Vòng Quay May Mắn',
    subtitle: 'Vòng Quay Niềm Vui',
    description:
      'Quay bánh xe sắc màu để chọn ngẫu nhiên số câu hỏi, chủ đề Giáo lý hoặc phần thưởng vui nhộn.',
    ageRange: '7–10 tuổi',
    suggestedPlayers: 'Cá nhân xung phong / 2 đội',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-200',
    cardBorder: 'border-amber-200 hover:border-amber-400',
    cardBg: 'from-amber-50/90 via-white to-amber-50/40',
    buttonBg: 'bg-amber-500 hover:bg-amber-600 text-amber-950',
  },
  {
    id: 'mount-sinai',
    title: 'Hành Trình Lên Núi Sinai',
    subtitle: 'Hành Trình Đức Tin – Chinh Phục Núi Sinai',
    description:
      'Đồng hành cùng thiếu nhi vượt qua các trạm thử thách từ chân núi lên tới Đỉnh Núi Sinai.',
    ageRange: '7–10 tuổi',
    suggestedPlayers: 'Cả lớp đồng hành / 2 đội',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    cardBorder: 'border-emerald-200 hover:border-emerald-400',
    cardBg: 'from-emerald-50/90 via-white to-emerald-50/40',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
];

interface GameSelectionModalProps {
  open: boolean;
  quiz: QuizWithQuestions | null;
  liturgicalSeason: LiturgicalSeasonId;
  onChangeLiturgicalSeason: (season: LiturgicalSeasonId) => void;
  onClose: () => void;
  onQuickPlayMode: (quiz: QuizWithQuestions, mode: GameModeId) => void;
  onConfigureMode: (quiz: QuizWithQuestions, mode: GameModeId) => void;
}

export const GameSelectionModal: React.FC<GameSelectionModalProps> = ({
  open,
  quiz,
  liturgicalSeason,
  onChangeLiturgicalSeason,
  onClose,
  onQuickPlayMode,
  onConfigureMode,
}) => {
  if (!open || !quiz) return null;

  const renderModeIcon = (id: GameModeId) => {
    switch (id) {
      case 'classic-quiz':
        return <HelpCircle className="w-8 h-8 text-sky-600" />;
      case 'mystery-tiles':
        return <Grid className="w-8 h-8 text-pink-600" />;
      case 'lucky-wheel':
        return <Compass className="w-8 h-8 text-amber-600" />;
      case 'mount-sinai':
        return <Mountain className="w-8 h-8 text-emerald-600" />;
    }
  };

  return (
    <div
      data-testid="game-selection-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
    >
      <div className="relative w-full max-w-5xl rounded-3xl bg-[#FFFDF7] border-4 border-sky-200 shadow-2xl overflow-hidden my-auto max-h-[94dvh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-sky-100 via-pink-100 to-amber-100 px-5 py-4 border-b border-sky-200 shrink-0">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-0.5 text-xs font-black text-sky-700 shadow-sm mb-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Bộ câu hỏi: {quiz.title} ({quiz.questions.length} câu)
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
              CHỌN HÀNH TRÌNH CỦA BẠN
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/80 hover:bg-white p-2 text-slate-500 hover:text-slate-800 shadow-sm transition"
            title="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* 4 Game Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {GAME_MODES_META.map((mode) => (
              <div
                key={mode.id}
                data-testid={`game-mode-card-${mode.id}`}
                className={`flex flex-col justify-between rounded-3xl border-2 bg-gradient-to-br ${mode.cardBg} ${mode.cardBorder} p-4 sm:p-5 shadow-sm transition-all hover:shadow-md`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm border border-slate-100">
                        {renderModeIcon(mode.id)}
                      </div>
                      <div>
                        <h3 className="text-lg sm:text-xl font-black text-slate-800">
                          {mode.title}
                        </h3>
                        <p className="text-xs font-extrabold text-slate-500">
                          {mode.subtitle}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm font-semibold text-slate-600 leading-relaxed mb-3">
                    {mode.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${mode.badgeColor}`}
                    >
                      🎂 {mode.ageRange}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                      <Users className="w-3 h-3" />
                      {mode.suggestedPlayers}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-2 border-t border-slate-200/60">
                  <button
                    type="button"
                    data-testid={`quick-play-${mode.id}`}
                    onClick={() => onQuickPlayMode(quiz, mode.id)}
                    className={`flex-1 inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-black shadow-sm transition ${mode.buttonBg}`}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Chơi ngay
                  </button>

                  <button
                    type="button"
                    data-testid={`configure-mode-${mode.id}`}
                    onClick={() => onConfigureMode(quiz, mode.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white hover:bg-slate-100 border-2 border-slate-200 px-3.5 py-2.5 text-xs sm:text-sm font-extrabold text-slate-700 transition"
                  >
                    <Settings className="w-4 h-4" />
                    Cài đặt
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Liturgical Season Theme Selector */}
          <div className="rounded-3xl bg-white border-2 border-amber-200/80 p-4 shadow-sm">
            <LiturgicalSelector
              value={liturgicalSeason}
              onChange={onChangeLiturgicalSeason}
              compact
            />
          </div>
        </div>
      </div>
    </div>
  );
};
