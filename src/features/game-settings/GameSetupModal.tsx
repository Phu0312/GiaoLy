import React, { useState } from 'react';
import {
  Play,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  GameSettings,
  QuizWithQuestions,
  GameModeId,
  WheelSubMode,
} from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { audioManager } from '@/services/audioManager';
import { SECRET_PICTURES } from '@/assets/illustrations';
import { WHEEL_DURATION_PRESETS_MS } from '@/features/lucky-wheel/luckyWheelEngine';
import { LiturgicalSelector } from '@/features/liturgical-seasons/LiturgicalSelector';

interface GameSetupModalProps {
  open: boolean;
  quiz: QuizWithQuestions | null;
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onStartPresentation: (settings: GameSettings) => void;
  onClose: () => void;
}

const TIME_PRESETS = [
  { label: 'Tự do', value: 0 },
  { label: '15s', value: 15 },
  { label: '20s', value: 20 },
  { label: '30s', value: 30 },
  { label: '45s', value: 45 },
];

const MODE_LABELS: { id: GameModeId; label: string }[] = [
  { id: 'classic-quiz', label: 'Đố vui ABCD' },
  { id: 'mystery-tiles', label: 'Lật ô bí mật' },
  { id: 'lucky-wheel', label: 'Vòng quay may mắn' },
  { id: 'mount-sinai', label: 'Hành trình núi Sinai' },
];

export const GameSetupModal: React.FC<GameSetupModalProps> = ({
  open,
  quiz,
  settings,
  onUpdateSettings,
  onStartPresentation,
  onClose,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  if (!open || !quiz) return null;

  const handleStartClick = () => {
    audioManager.unlock();
    audioManager.setVolume(settings.volume);
    onStartPresentation(settings);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-setup-title"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Đóng cài đặt trò chơi"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="pr-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            Cài đặt trước khi trình chiếu
          </p>
          <h2
            id="game-setup-title"
            className="text-xl font-bold text-slate-900"
          >
            {quiz.title}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {quiz.category} • {quiz.questions.length} câu hỏi
          </p>
        </div>

        {/* 1. Game Mode Quick Pills */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700">
            Chế độ trò chơi
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MODE_LABELS.map((m) => {
              const active = settings.gameMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`setup-mode-${m.id}`}
                  onClick={() => onUpdateSettings({ gameMode: m.id })}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Timer Presets */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700">
            Thời gian suy nghĩ mỗi câu
          </span>
          <div className="flex flex-wrap gap-2">
            {TIME_PRESETS.map((preset) => {
              const active = settings.timePerQuestion === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ timePerQuestion: preset.value })
                  }
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    active
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Mode-Specific Essential Row */}
        {settings.gameMode === 'mystery-tiles' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Số ô cửa:
              </span>
              <div className="flex gap-1.5">
                {[6, 9, 12, 16].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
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
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {cnt} ô
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Bật chế độ &ldquo;Khám phá bức tranh&rdquo;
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
                  const active = settings.mysteryTiles.secretPictureUrl === pic.url;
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
                      className={`rounded-lg border p-0.5 ${
                        active ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200'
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
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Kiểu vòng quay:
              </span>
              <div className="flex gap-1.5">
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
                        luckyWheel: { ...settings.luckyWheel, subMode: sm.id },
                      })
                    }
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                      settings.luckyWheel.subMode === sm.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {sm.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
              <span className="text-xs font-semibold text-slate-700">
                Thời gian quay:
              </span>
              <div className="flex gap-1.5">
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
                          ? 'bg-blue-600 text-white border-blue-600'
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
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Số trạm trên núi:
            </span>
            <div className="flex gap-1.5">
              {[5, 10, 15].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      mountSinai: { ...settings.mountSinai, stationCount: cnt },
                    })
                  }
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold border ${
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

        {/* Collapsible Advanced Options */}
        <div className="rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-xl"
          >
            <span>Tùy chọn thêm (Trộn câu, Đội thi, Thiên thần 3D, Mùa phụng vụ)</span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showAdvanced && (
            <div className="px-3.5 pb-4 pt-2 border-t border-slate-100 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Trộn câu hỏi</span>
                  <Switch
                    checked={settings.shuffleQuestions}
                    onCheckedChange={(v) =>
                      onUpdateSettings({ shuffleQuestions: v })
                    }
                    label="Trộn câu hỏi"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Trộn đáp án</span>
                  <Switch
                    checked={settings.shuffleAnswers}
                    onCheckedChange={(v) =>
                      onUpdateSettings({ shuffleAnswers: v })
                    }
                    label="Trộn đáp án"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Thi đua 2 đội</span>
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
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Thiên Thần 3D</span>
                  <Switch
                    checked={settings.angelMascot.enabled}
                    onCheckedChange={(v) =>
                      onUpdateSettings({
                        angelMascot: { ...settings.angelMascot, enabled: v },
                      })
                    }
                    label="Thiên Thần 3D"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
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

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="button"
            variant="emerald"
            size="lg"
            onClick={handleStartClick}
          >
            <Play className="w-4 h-4 fill-current" />
            Bắt đầu trình chiếu ({quiz.questions.length} câu)
          </Button>
        </div>
      </div>
    </div>
  );
};
