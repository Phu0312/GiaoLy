import React, { useState } from 'react';
import {
  Clock,
  Shuffle,
  Volume2,
  Sparkles,
  Users,
  Play,
  X,
  Palette,
} from 'lucide-react';
import { GameSettings, QuizWithQuestions, AppThemeId } from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { APP_THEMES } from '@/utils/themes';
import { audioManager } from '@/services/audioManager';

interface GameSetupModalProps {
  open: boolean;
  quiz: QuizWithQuestions | null;
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onStartPresentation: (settings: GameSettings) => void;
  onClose: () => void;
}

const TIME_PRESETS = [
  { label: 'Không giới hạn', value: 0 },
  { label: '10 giây', value: 10 },
  { label: '15 giây', value: 15 },
  { label: '20 giây', value: 20 },
  { label: '30 giây', value: 30 },
  { label: '45 giây', value: 45 },
  { label: '60 giây', value: 60 },
];

export const GameSetupModal: React.FC<GameSetupModalProps> = ({
  open,
  quiz,
  settings,
  onUpdateSettings,
  onStartPresentation,
  onClose,
}) => {
  const [customSeconds, setCustomSeconds] = useState<string>(
    TIME_PRESETS.some((p) => p.value === settings.timePerQuestion)
      ? ''
      : String(settings.timePerQuestion)
  );
  const [isCustomTime, setIsCustomTime] = useState<boolean>(
    !TIME_PRESETS.some((p) => p.value === settings.timePerQuestion)
  );

  if (!open || !quiz) return null;

  const handleSelectTimePreset = (val: number) => {
    setIsCustomTime(false);
    onUpdateSettings({ timePerQuestion: val });
  };

  const handleCustomTimeChange = (raw: string) => {
    setCustomSeconds(raw);
    const num = Math.max(5, Math.min(300, parseInt(raw, 10) || 25));
    onUpdateSettings({ timePerQuestion: num });
  };

  const handleStartClick = () => {
    // Unlock audio on user click interaction (Rule #13)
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
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-4xl border-4 border-[#BDE7FF] bg-[#FFFDF7] p-6 md:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-rose-100 hover:text-rose-600"
          aria-label="Đóng cài đặt trò chơi"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="mb-6">
          <span className="inline-block rounded-full bg-[#BDE7FF] px-3 py-1 text-xs font-extrabold text-sky-900 mb-1.5">
            CÀI ĐẶT TRƯỚC KHI TRÌNH CHIẾU
          </span>
          <h2 id="game-setup-title" className="text-2xl md:text-3xl font-black text-slate-800">
            {quiz.title}
          </h2>
          <p className="text-sm font-bold text-slate-500 mt-1">
            Chủ đề: {quiz.category} • {quiz.questions.length} câu hỏi • Độ tuổi: {quiz.recommendedAge}
          </p>
        </div>

        <div className="space-y-6">
          {/* 6.1. Thời gian */}
          <div className="rounded-3xl border-2 border-sky-200 bg-[#BDE7FF]/20 p-5 space-y-4">
            <h3 className="flex items-center gap-2 text-base font-black text-sky-950">
              <Clock className="w-5 h-5 text-sky-600" />
              1. Thời gian suy nghĩ mỗi câu hỏi
            </h3>

            <div className="flex flex-wrap gap-2">
              {TIME_PRESETS.map((preset) => {
                const active =
                  !isCustomTime && settings.timePerQuestion === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => handleSelectTimePreset(preset.value)}
                    className={`rounded-2xl px-4 py-2 text-xs sm:text-sm font-extrabold transition-all ${
                      active
                        ? 'bg-sky-500 text-white shadow-sm scale-105'
                        : 'bg-white text-slate-700 border-2 border-sky-100 hover:border-sky-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setIsCustomTime(true);
                  if (!customSeconds) {
                    handleCustomTimeChange('25');
                  }
                }}
                className={`rounded-2xl px-4 py-2 text-xs sm:text-sm font-extrabold transition-all ${
                  isCustomTime
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'bg-white text-slate-700 border-2 border-sky-100 hover:border-sky-300'
                }`}
              >
                Thời gian tùy chỉnh
              </button>
            </div>

            {isCustomTime && (
              <div className="flex items-center gap-3 bg-white rounded-2xl p-3 border border-sky-200 max-w-xs">
                <label className="text-xs font-extrabold text-slate-700">
                  Nhập số giây (5–300s):
                </label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={customSeconds}
                  onChange={(e) => handleCustomTimeChange(e.target.value)}
                  className="w-20 rounded-xl border-2 border-sky-300 px-2.5 py-1 text-center text-sm font-black text-sky-800 focus:outline-none"
                />
              </div>
            )}

            {settings.timePerQuestion > 0 && (
              <div className="flex items-center justify-between bg-white/80 rounded-2xl px-4 py-2.5 border border-sky-100">
                <div>
                  <p className="text-sm font-extrabold text-slate-800">
                    Tự động bắt đầu đếm giờ khi hiện câu hỏi
                  </p>
                  <p className="text-xs text-slate-500">
                    Nếu tắt, Giáo lý viên sẽ bấm nút "Bắt đầu" (hoặc phím Space) khi đọc xong câu hỏi
                  </p>
                </div>
                <Switch
                  checked={settings.autoStartTimer}
                  onCheckedChange={(v) =>
                    onUpdateSettings({ autoStartTimer: v })
                  }
                  label="Tự động bắt đầu đếm giờ"
                />
              </div>
            )}
          </div>

          {/* 6.2. Thứ tự câu hỏi & đáp án */}
          <div className="rounded-3xl border-2 border-amber-200 bg-[#FFF1B8]/30 p-5 space-y-3">
            <h3 className="flex items-center gap-2 text-base font-black text-amber-950">
              <Shuffle className="w-5 h-5 text-amber-600" />
              2. Thứ tự câu hỏi và đáp án
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center justify-between bg-white rounded-2xl p-3.5 border border-amber-200">
                <div>
                  <p className="text-sm font-extrabold text-slate-800">
                    Trộn ngẫu nhiên câu hỏi
                  </p>
                  <p className="text-xs text-slate-500">
                    {settings.shuffleQuestions
                      ? 'Đang bật: Xáo trộn thứ tự câu'
                      : 'Đang tắt: Chơi theo thứ tự gốc'}
                  </p>
                </div>
                <Switch
                  checked={settings.shuffleQuestions}
                  onCheckedChange={(v) =>
                    onUpdateSettings({ shuffleQuestions: v })
                  }
                  label="Trộn ngẫu nhiên câu hỏi"
                />
              </div>

              <div className="flex items-center justify-between bg-white rounded-2xl p-3.5 border border-amber-200">
                <div>
                  <p className="text-sm font-extrabold text-slate-800">
                    Trộn ngẫu nhiên vị trí đáp án
                  </p>
                  <p className="text-xs text-slate-500">
                    {settings.shuffleAnswers
                      ? 'Đang bật: Đảo vị trí A/B/C/D'
                      : 'Đang tắt: Giữ nguyên vị trí A/B/C/D'}
                  </p>
                </div>
                <Switch
                  checked={settings.shuffleAnswers}
                  onCheckedChange={(v) =>
                    onUpdateSettings({ shuffleAnswers: v })
                  }
                  label="Trộn ngẫu nhiên vị trí đáp án"
                />
              </div>
            </div>
          </div>

          {/* 6.4. Chế độ chơi */}
          <div className="rounded-3xl border-2 border-pink-200 bg-[#FFD6E7]/25 p-5 space-y-3">
            <h3 className="flex items-center gap-2 text-base font-black text-pink-950">
              <Users className="w-5 h-5 text-pink-600" />
              3. Chế độ tổ chức lớp học
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onUpdateSettings({ playMode: 'catechist' })}
                className={`rounded-2xl border-2 p-4 text-left transition-all ${
                  settings.playMode === 'catechist'
                    ? 'border-pink-500 bg-white shadow-sm ring-2 ring-pink-200'
                    : 'border-pink-100 bg-white/60 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-black text-slate-800">
                    🙋 Giáo lý viên điều khiển (Mặc định)
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Các em xung phong giơ tay trả lời miệng. Giáo lý viên chủ động công bố đáp án.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ playMode: 'two-teams' })}
                className={`rounded-2xl border-2 p-4 text-left transition-all ${
                  settings.playMode === 'two-teams'
                    ? 'border-pink-500 bg-white shadow-sm ring-2 ring-pink-200'
                    : 'border-pink-100 bg-white/60 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-black text-slate-800">
                    🏆 Thi đua 2 Đội (Tùy chọn)
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Thêm bảng điểm nhỏ cho 2 đội thi đua trên màn hình chiếu.
                </p>
              </button>
            </div>

            {settings.playMode === 'two-teams' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tên Đội 1
                  </label>
                  <input
                    type="text"
                    value={settings.teamAName}
                    onChange={(e) =>
                      onUpdateSettings({ teamAName: e.target.value })
                    }
                    className="w-full rounded-xl border-2 border-pink-200 bg-white px-3 py-1.5 text-sm font-extrabold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tên Đội 2
                  </label>
                  <input
                    type="text"
                    value={settings.teamBName}
                    onChange={(e) =>
                      onUpdateSettings({ teamBName: e.target.value })
                    }
                    className="w-full rounded-xl border-2 border-pink-200 bg-white px-3 py-1.5 text-sm font-extrabold"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 6.3. Âm thanh & Hiệu ứng + Chủ đề */}
          <div className="rounded-3xl border-2 border-purple-200 bg-[#E5D5FF]/25 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-base font-black text-purple-950">
                <Sparkles className="w-5 h-5 text-purple-600" />
                4. Âm thanh & Hiệu ứng sinh động
              </h3>

              {/* Volume Slider */}
              <div className="flex items-center gap-2 bg-white rounded-xl px-3 py-1.5 border border-purple-200">
                <Volume2 className="w-4 h-4 text-purple-600" />
                <span className="text-xs font-extrabold text-slate-700">
                  Âm lượng: {Math.round(settings.volume * 100)}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.volume}
                  onChange={(e) => {
                    const vol = parseFloat(e.target.value);
                    audioManager.setVolume(vol);
                    onUpdateSettings({ volume: vol });
                  }}
                  className="w-24 accent-purple-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
              {[
                {
                  key: 'revealSoundEnabled' as const,
                  label: 'Âm thanh công bố đáp án',
                },
                {
                  key: 'countdownSoundEnabled' as const,
                  label: 'Âm thanh đếm ngược & hết giờ',
                },
                {
                  key: 'bgmEnabled' as const,
                  label: 'Nhạc nền dịu nhẹ',
                },
                {
                  key: 'confettiEnabled' as const,
                  label: 'Hiệu ứng pháo giấy chúc mừng',
                },
                {
                  key: 'starEffectEnabled' as const,
                  label: 'Hiệu ứng ngôi sao lấp lánh',
                },
                {
                  key: 'transitionAnimationEnabled' as const,
                  label: 'Hoạt ảnh chuyển câu mượt mà',
                },
                {
                  key: 'shakeOnTimeoutEnabled' as const,
                  label: 'Hiệu ứng rung nhẹ khi hết giờ',
                },
                {
                  key: 'reduceMotion' as const,
                  label: 'Chế độ giảm chuyển động',
                },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between bg-white rounded-xl px-3.5 py-2 border border-purple-100"
                >
                  <span className="font-bold text-slate-700">{item.label}</span>
                  <Switch
                    checked={Boolean(settings[item.key])}
                    onCheckedChange={(v) =>
                      onUpdateSettings({ [item.key]: v })
                    }
                    label={item.label}
                  />
                </div>
              ))}
            </div>

            {/* Theme Picker */}
            <div className="pt-2">
              <label className="flex items-center gap-1.5 text-xs font-extrabold text-purple-900 uppercase mb-2">
                <Palette className="w-4 h-4" />
                Chủ đề màu sắc màn hình trình chiếu:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.values(APP_THEMES).map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ theme: theme.id as AppThemeId })
                    }
                    className={`rounded-xl border-2 p-2.5 text-center transition-all ${
                      settings.theme === theme.id
                        ? 'border-purple-600 bg-white font-black shadow-sm'
                        : 'border-white/70 bg-white/60 hover:bg-white font-bold text-slate-600'
                    }`}
                  >
                    <div className="text-lg">{theme.icon}</div>
                    <div className="text-xs mt-0.5">{theme.name}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="mt-7 flex flex-wrap items-center justify-end gap-3">
          <Button type="button" variant="outline" size="lg" onClick={onClose}>
            Đóng
          </Button>
          <Button
            type="button"
            variant="emerald"
            size="xl"
            onClick={handleStartClick}
          >
            <Play className="w-6 h-6 fill-current" />
            Bắt đầu trình chiếu ({quiz.questions.length} câu)
          </Button>
        </div>
      </div>
    </div>
  );
};
