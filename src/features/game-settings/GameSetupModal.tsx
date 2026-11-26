import React from 'react';
import { GameSettings, QuizWithQuestions } from '@/types/quiz';
import { audioManager } from '@/services/audioManager';

interface Props {
  open: boolean;
  quiz: QuizWithQuestions | null;
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onStartPresentation: (settings: GameSettings) => void;
  onClose: () => void;
}

export const GameSetupModal: React.FC<Props> = ({ open, quiz, settings, onUpdateSettings, onStartPresentation, onClose }) => {
  if (!open || !quiz) return null;
  return <div role="dialog" aria-modal="true" aria-label="Cài đặt trò chơi ABCD" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"><div className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl">
    <div><h2 className="text-xl font-bold">Đố vui giáo lý ABCD</h2><p className="text-sm text-slate-600">{quiz.title} · {quiz.questions.length} câu</p></div>
    <label className="block text-sm font-semibold">Thời gian mỗi câu<select className="mt-1 w-full rounded-lg border p-2" value={settings.timePerQuestion} onChange={(e) => onUpdateSettings({ timePerQuestion: Number(e.target.value) })}>{[0, 15, 20, 30, 45].map((value) => <option key={value} value={value}>{value === 0 ? 'Không giới hạn' : `${value} giây`}</option>)}</select></label>
    <label className="flex gap-2 text-sm"><input type="checkbox" checked={settings.shuffleQuestions} onChange={(e) => onUpdateSettings({ shuffleQuestions: e.target.checked })}/>Trộn câu hỏi</label>
    <label className="flex gap-2 text-sm"><input type="checkbox" checked={settings.shuffleAnswers} onChange={(e) => onUpdateSettings({ shuffleAnswers: e.target.checked })}/>Trộn đáp án</label>
    <div className="flex justify-end gap-2"><button className="rounded-lg border px-4 py-2" onClick={onClose}>Đóng</button><button className="rounded-lg bg-blue-600 px-4 py-2 font-bold text-white" onClick={() => { audioManager.unlock(); audioManager.setVolume(settings.volume); onStartPresentation({ ...settings, gameMode: 'classic-quiz', playMode: 'catechist', surpriseGift: { ...settings.surpriseGift, enabled: false } }); }}>Bắt đầu</button></div>
  </div></div>;
};
