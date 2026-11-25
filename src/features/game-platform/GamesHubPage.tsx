import React, { useEffect, useState } from 'react';
import {
  Play,
  ChevronDown,
  ChevronUp,
  Check,
  BookOpen,
} from 'lucide-react';
import {
  GameModeId,
  GameSettings,
  GiftTriggerMode,
  Quiz,
  QuizWithQuestions,
  WheelSubMode,
} from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { EmptyState } from '@/components/ui/empty-state';
import { GameModeArtwork } from './components/GameModeArtwork';
import { WHEEL_DURATION_PRESETS_MS } from '@/features/lucky-wheel/luckyWheelEngine';
import { SECRET_PICTURES } from '@/assets/illustrations';
import { LiturgicalSelector } from '@/features/liturgical-seasons/LiturgicalSelector';
import { audioManager } from '@/services/audioManager';

interface GamesHubPageProps {
  quizzes: Quiz[];
  preselectedQuizId: string | null;
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onLoadQuizWithQuestions: (quizId: string) => Promise<QuizWithQuestions | null>;
  onStartGame: (quiz: QuizWithQuestions, chosenSettings: GameSettings) => void;
  onCreateNewQuiz: () => void;
}

const GAME_CARDS: {
  id: GameModeId;
  title: string;
  tagline: string;
  accentRing: string;
}[] = [
  {
    id: 'classic-quiz',
    title: 'Đố vui ABCD',
    tagline: 'Trắc nghiệm 4 lựa chọn rõ nét trên màn hình trình chiếu',
    accentRing: 'border-blue-600 ring-1 ring-blue-600 bg-blue-50/40',
  },
  {
    id: 'mystery-tiles',
    title: 'Lật ô bí mật',
    tagline: 'Mở từng cánh cửa 3D khám phá bức tranh Công giáo ẩn giấu',
    accentRing: 'border-rose-500 ring-1 ring-rose-500 bg-rose-50/35',
  },
  {
    id: 'lucky-wheel',
    title: 'Vòng quay may mắn',
    tagline: 'Quay vòng quay 3D chọn ngẫu nhiên câu hỏi, chủ đề hoặc thưởng',
    accentRing: 'border-amber-500 ring-1 ring-amber-500 bg-amber-50/40',
  },
  {
    id: 'mount-sinai',
    title: 'Hành trình núi Sinai',
    tagline: 'Chinh phục các trạm thử thách 3D từ chân núi lên tới đỉnh',
    accentRing: 'border-emerald-600 ring-1 ring-emerald-600 bg-emerald-50/40',
  },
];

const TIME_PRESETS = [
  { label: 'Tự do', value: 0 },
  { label: '15s', value: 15 },
  { label: '20s', value: 20 },
  { label: '30s', value: 30 },
  { label: '45s', value: 45 },
];

export const GamesHubPage: React.FC<GamesHubPageProps> = ({
  quizzes,
  preselectedQuizId,
  settings,
  onUpdateSettings,
  onLoadQuizWithQuestions,
  onStartGame,
  onCreateNewQuiz,
}) => {
  const [selectedQuizId, setSelectedQuizId] = useState<string>(
    preselectedQuizId || quizzes[0]?.id || ''
  );
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);

  useEffect(() => {
    if (preselectedQuizId && quizzes.some((q) => q.id === preselectedQuizId)) {
      setSelectedQuizId(preselectedQuizId);
    } else if (!selectedQuizId && quizzes.length > 0) {
      setSelectedQuizId(quizzes[0].id);
    }
  }, [preselectedQuizId, quizzes, selectedQuizId]);

  const activeQuizSummary =
    quizzes.find((q) => q.id === selectedQuizId) || quizzes[0] || null;

  const handleLaunch = async () => {
    if (!activeQuizSummary || isLaunching) return;
    setIsLaunching(true);
    try {
      audioManager.unlock();
      audioManager.setVolume(settings.volume);
      const full = await onLoadQuizWithQuestions(activeQuizSummary.id);
      if (full) {
        onStartGame(full, settings);
      }
    } finally {
      setIsLaunching(false);
    }
  };

  if (quizzes.length === 0) {
    return (
      <EmptyState
        icon={<BookOpen className="w-6 h-6" />}
        title="Chưa có bộ câu hỏi để chơi"
        description="Hãy tạo bộ câu hỏi giáo lý đầu tiên để tổ chức trò chơi cho các em thiếu nhi."
        action={
          <Button type="button" variant="default" onClick={onCreateNewQuiz}>
            Tạo bộ câu hỏi mới
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6" data-testid="games-hub-page">
      {/* Header */}
      <div className="border-b border-slate-200/80 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Chọn trò chơi giáo lý
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Chọn hình thức trò chơi, bộ câu hỏi muốn dùng và bắt đầu trình chiếu ngay.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: 4 Iconic Game Mode Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {GAME_CARDS.map((card) => {
            const isSelected = settings.gameMode === card.id;
            return (
              <button
                key={card.id}
                type="button"
                data-testid={`game-mode-card-${card.id}`}
                onClick={() => onUpdateSettings({ gameMode: card.id })}
                className={`group relative flex flex-col items-start rounded-2xl border p-5 text-left transition-all ${
                  isSelected
                    ? `${card.accentRing} shadow-sm`
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className="w-full flex items-start justify-between gap-3 mb-3">
                  <GameModeArtwork mode={card.id} className="w-16 h-16 shrink-0" />
                  {isSelected && (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>

                <h2 className="text-base font-bold text-slate-900 mb-1">
                  {card.title}
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {card.tagline}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right 5 cols: Quiz Picker + Essential Quick Config + Launch */}
        <aside className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
          {/* 1. Quiz Selector */}
          <div>
            <label
              htmlFor="games-hub-quiz-select"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              1. Bộ câu hỏi áp dụng
            </label>
            <select
              id="games-hub-quiz-select"
              value={activeQuizSummary?.id || ''}
              onChange={(e) => setSelectedQuizId(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              {quizzes.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title} ({q.questionCount} câu)
                </option>
              ))}
            </select>
          </div>

          {/* 2. Quick Essential Config */}
          <div className="space-y-4 pt-3 border-t border-slate-100">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              2. Cấu hình nhanh
            </span>

            {/* Timer Pills */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700">
                Thời gian mỗi câu
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TIME_PRESETS.map((preset) => {
                  const active = settings.timePerQuestion === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ timePerQuestion: preset.value })
                      }
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode-Specific Quick Options */}
            {settings.gameMode === 'classic-quiz' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Trộn ngẫu nhiên câu hỏi
                  </span>
                  <Switch
                    checked={settings.shuffleQuestions}
                    onCheckedChange={(v) =>
                      onUpdateSettings({ shuffleQuestions: v })
                    }
                    label="Trộn câu hỏi"
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Trộn vị trí đáp án A/B/C/D
                  </span>
                  <Switch
                    checked={settings.shuffleAnswers}
                    onCheckedChange={(v) =>
                      onUpdateSettings({ shuffleAnswers: v })
                    }
                    label="Trộn đáp án"
                  />
                </div>
              </div>
            )}

            {settings.gameMode === 'mystery-tiles' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Số lượng ô cửa:
                  </span>
                  <div className="flex gap-1.5">
                    {[6, 9, 12, 16].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        data-testid={`tile-count-${cnt}`}
                        onClick={() =>
                          onUpdateSettings({
                            mysteryTiles: {
                              ...settings.mysteryTiles,
                              tileCount: cnt,
                            },
                          })
                        }
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                          settings.mysteryTiles.tileCount === cnt
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {cnt} ô
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Chế độ &ldquo;Khám phá bức tranh&rdquo;
                  </span>
                  <Switch
                    checked={settings.mysteryTiles.secretPictureEnabled}
                    onCheckedChange={(v) =>
                      onUpdateSettings({
                        mysteryTiles: {
                          ...settings.mysteryTiles,
                          secretPictureEnabled: v,
                        },
                      })
                    }
                    label="Khám phá bức tranh"
                  />
                </div>

                {settings.mysteryTiles.secretPictureEnabled && (
                  <div className="grid grid-cols-5 gap-1.5">
                    {SECRET_PICTURES.map((pic) => {
                      const active =
                        settings.mysteryTiles.secretPictureUrl === pic.url;
                      return (
                        <button
                          key={pic.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              mysteryTiles: {
                                ...settings.mysteryTiles,
                                secretPictureUrl: pic.url,
                                secretPictureTitle: pic.title,
                                secretPictureDescription: pic.description,
                              },
                            })
                          }
                          title={pic.title}
                          className={`rounded-lg border p-0.5 transition ${
                            active
                              ? 'border-blue-600 ring-1 ring-blue-600'
                              : 'border-slate-200'
                          }`}
                        >
                          <img
                            src={pic.url}
                            alt={pic.title}
                            className="h-9 w-full object-cover rounded"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {settings.gameMode === 'lucky-wheel' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'question-number', label: 'Số câu hỏi' },
                      { id: 'topic', label: 'Chủ đề' },
                      { id: 'reward', label: 'Phần thưởng' },
                    ] as { id: WheelSubMode; label: string }[]
                  ).map((sm) => (
                    <button
                      key={sm.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          luckyWheel: {
                            ...settings.luckyWheel,
                            subMode: sm.id,
                          },
                        })
                      }
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                        settings.luckyWheel.subMode === sm.id
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {sm.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Không lặp lại ô đã quay
                  </span>
                  <Switch
                    checked={settings.luckyWheel.removeAfterSpin}
                    onCheckedChange={(v) =>
                      onUpdateSettings({
                        luckyWheel: {
                          ...settings.luckyWheel,
                          removeAfterSpin: v,
                        },
                      })
                    }
                    label="Không lặp lại ô đã quay"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Thời gian quay:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {WHEEL_DURATION_PRESETS_MS.map((ms) => {
                      const effectiveDuration =
                        settings.luckyWheel.spinDurationMs >= 5000
                          ? settings.luckyWheel.spinDurationMs
                          : 8000;
                      const active = effectiveDuration === ms;
                      return (
                        <button
                          key={ms}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              luckyWheel: {
                                ...settings.luckyWheel,
                                spinDurationMs: ms,
                              },
                            })
                          }
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                            active
                              ? 'bg-amber-500 text-white border-amber-500'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {ms / 1000}s
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {settings.gameMode === 'mount-sinai' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  Số trạm leo núi:
                </span>
                <div className="flex gap-1.5">
                  {[5, 10, 15].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      data-testid={`sinai-stations-${cnt}`}
                      onClick={() =>
                        onUpdateSettings({
                          mountSinai: {
                            ...settings.mountSinai,
                            stationCount: cnt,
                          },
                        })
                      }
                      className={`rounded-lg px-3 py-1 text-xs font-semibold border ${
                        settings.mountSinai.stationCount === cnt
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {cnt} trạm
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Collapsible Advanced Options */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100/70 rounded-xl transition-colors"
            >
              <span>Tùy chọn nâng cao (Đội thi, Thiên thần 3D, Hộp quà)</span>
              {showAdvanced ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {showAdvanced && (
              <div className="px-3.5 pb-4 pt-2 border-t border-slate-200/70 space-y-3 text-xs">
                {/* 2-Team Toggle */}
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">
                    Chế độ thi đua 2 đội
                  </span>
                  <Switch
                    checked={settings.playMode === 'two-teams'}
                    onCheckedChange={(v) =>
                      onUpdateSettings({
                        playMode: v ? 'two-teams' : 'catechist',
                      })
                    }
                    label="Thi đua 2 đội"
                  />
                </div>

                {/* Angel Mascot Toggle */}
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">
                    Linh vật Thiên Thần 3D
                  </span>
                  <Switch
                    checked={settings.angelMascot.enabled}
                    onCheckedChange={(v) =>
                      onUpdateSettings({
                        angelMascot: { ...settings.angelMascot, enabled: v },
                      })
                    }
                    label="Linh vật Thiên Thần 3D"
                  />
                </div>

                {/* Surprise Gift Box */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">
                      Hộp Quà Yêu Thương 3D
                    </span>
                    <Switch
                      checked={settings.surpriseGift.enabled}
                      onCheckedChange={(v) =>
                        onUpdateSettings({
                          surpriseGift: { ...settings.surpriseGift, enabled: v },
                        })
                      }
                      label="Hộp Quà Yêu Thương"
                    />
                  </div>
                  {settings.surpriseGift.enabled && (
                    <select
                      value={settings.surpriseGift.triggerMode}
                      onChange={(e) =>
                        onUpdateSettings({
                          surpriseGift: {
                            ...settings.surpriseGift,
                            triggerMode: e.target.value as GiftTriggerMode,
                          },
                        })
                      }
                      className="w-full h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium"
                    >
                      <option value="manual">Mở thủ công trên thanh điều khiển</option>
                      <option value="every-3">Tự động mở sau mỗi 3 câu</option>
                      <option value="every-5">Tự động mở sau mỗi 5 câu</option>
                      <option value="end-of-game">Tự động mở cuối trò chơi</option>
                    </select>
                  )}
                </div>

                {/* Reduce Motion */}
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">
                    Giảm hiệu ứng chuyển động
                  </span>
                  <Switch
                    checked={settings.reduceMotion}
                    onCheckedChange={(v) =>
                      onUpdateSettings({ reduceMotion: v })
                    }
                    label="Giảm hiệu ứng"
                  />
                </div>

                {/* Liturgical Season compact inside advanced */}
                <div className="pt-2 border-t border-slate-200/70">
                  <LiturgicalSelector
                    value={settings.liturgicalSeason}
                    onChange={(season) =>
                      onUpdateSettings({ liturgicalSeason: season })
                    }
                    compact
                  />
                </div>
              </div>
            )}
          </div>

          {/* Primary Launch Button */}
          <Button
            type="button"
            variant="emerald"
            size="lg"
            data-testid="games-hub-start-btn"
            disabled={!activeQuizSummary || isLaunching}
            onClick={handleLaunch}
            className="w-full text-base shadow-sm"
          >
            <Play className="w-5 h-5 fill-current" />
            Bắt đầu trò chơi
          </Button>
        </aside>
      </div>
    </div>
  );
};
