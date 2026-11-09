import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, BookOpen, Sparkles, X } from 'lucide-react';
import { QuestionFormValues } from '@/utils/validation';
import { OptionKey } from '@/types/quiz';
import { Button } from '@/components/ui/button';

interface QuestionPreviewModalProps {
  open: boolean;
  question: QuestionFormValues | null;
  questionNumber: number;
  onClose: () => void;
}

const OPTION_STYLES: Record<
  OptionKey,
  { bg: string; border: string; badge: string; text: string }
> = {
  A: {
    bg: 'bg-[#BDE7FF]',
    border: 'border-sky-300',
    badge: 'bg-sky-600 text-white',
    text: 'text-sky-950',
  },
  B: {
    bg: 'bg-[#FFD6E7]',
    border: 'border-pink-300',
    badge: 'bg-pink-600 text-white',
    text: 'text-pink-950',
  },
  C: {
    bg: 'bg-[#FFF1B8]',
    border: 'border-amber-300',
    badge: 'bg-amber-600 text-white',
    text: 'text-amber-950',
  },
  D: {
    bg: 'bg-[#E5D5FF]',
    border: 'border-purple-300',
    badge: 'bg-purple-600 text-white',
    text: 'text-purple-950',
  },
};

export const QuestionPreviewModal: React.FC<QuestionPreviewModalProps> = ({
  open,
  question,
  questionNumber,
  onClose,
}) => {
  const [showCorrect, setShowCorrect] = useState(false);

  if (!open || !question) return null;

  const options: { key: OptionKey; text: string }[] = [
    { key: 'A', text: question.optionA || '(Chưa nhập đáp án A)' },
    { key: 'B', text: question.optionB || '(Chưa nhập đáp án B)' },
    { key: 'C', text: question.optionC || '(Chưa nhập đáp án C)' },
    { key: 'D', text: question.optionD || '(Chưa nhập đáp án D)' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-4xl rounded-4xl border-4 border-[#BDE7FF] bg-[#FFFDF7] p-6 md:p-8 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <span className="rounded-full bg-[#BDE7FF] px-3.5 py-1 text-xs font-black text-sky-900">
              XEM TRƯỚC MÀN HÌNH CHIẾU – CÂU SỐ {questionNumber}
            </span>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
              Độ khó: {question.difficulty}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={showCorrect ? 'outline' : 'emerald'}
              size="sm"
              onClick={() => setShowCorrect((prev) => !prev)}
            >
              {showCorrect ? (
                <>
                  <EyeOff className="w-4 h-4" />
                  Ẩn đáp án đúng
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" />
                  Thử công bố đáp án
                </>
              )}
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-rose-100 hover:text-rose-600"
              aria-label="Đóng xem trước"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Question Card */}
        <div className="rounded-3xl border-3 border-sky-200 bg-white p-6 md:p-8 shadow-cute text-center mb-6">
          <p className="text-2xl md:text-3xl font-black text-slate-800 leading-snug">
            {question.content || '(Chưa nhập nội dung câu hỏi)'}
          </p>

          {question.imageUrl && (
            <div className="mt-5 flex justify-center">
              <img
                src={question.imageUrl}
                alt="Minh họa câu hỏi"
                className="max-h-48 rounded-2xl border-2 border-sky-100 object-contain shadow-sm"
              />
            </div>
          )}
        </div>

        {/* 4 Answer Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {options.map((opt) => {
            const isCorrect = question.correctAnswer === opt.key;
            const style = OPTION_STYLES[opt.key];

            return (
              <div
                key={opt.key}
                className={`flex items-center gap-4 rounded-3xl border-3 p-5 transition-all ${
                  showCorrect
                    ? isCorrect
                      ? 'bg-[#CFF5D2] border-emerald-500 ring-4 ring-emerald-300/60 scale-[1.01]'
                      : 'bg-slate-100 border-slate-200 opacity-50'
                    : `${style.bg} ${style.border}`
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl font-black shadow-sm ${
                    showCorrect && isCorrect ? 'bg-emerald-600 text-white' : style.badge
                  }`}
                >
                  {opt.key}
                </div>
                <div className="flex-1 text-left">
                  <p className={`text-lg md:text-xl font-extrabold ${style.text}`}>
                    {opt.text}
                  </p>
                </div>
                {showCorrect && isCorrect && (
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
                )}
              </div>
            );
          })}
        </div>

        {/* Explanation & Bible Verse when revealed */}
        {showCorrect && (question.explanation || question.bibleVerse) && (
          <div className="rounded-3xl border-2 border-emerald-300 bg-[#CFF5D2]/50 p-5 space-y-2">
            {question.explanation && (
              <div className="flex items-start gap-2.5 text-emerald-950">
                <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-base font-bold">{question.explanation}</p>
              </div>
            )}
            {question.bibleVerse && (
              <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-800 pl-7">
                <BookOpen className="w-4 h-4" />
                <span>Nguồn / Trích dẫn: {question.bibleVerse}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
